import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuditSeverity,
  FileAccessScope,
  FileScanStatus,
  OpeningStage,
  RoleCode,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import * as path from 'path';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CompleteUploadDto, CreateUploadIntentDto } from './dto/documents.dto';

const ALLOWED_MIME_EXTENSIONS: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
};

const MAGIC_BYTES_PREFIX: Record<string, string[]> = {
  'application/pdf': ['25504446'], // %PDF
  'image/png': ['89504e47'],
  'image/jpeg': ['ffd8ff'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['504b0304'], // PK..
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['504b0304'],
};

@Injectable()
export class DocumentsService {
  private readonly s3Client: S3Client;
  private readonly bucket: string;
  private readonly signedUrlExpiresSeconds: number;
  private readonly maxUploadSizeBytes: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly auditLogs: AuditLogsService,
  ) {
    this.bucket =
      this.configService.get<string>('S3_BUCKET') || 'utms-private-docs';
    this.signedUrlExpiresSeconds = Number(
      this.configService.get<string>('SIGNED_URL_EXPIRES_SECONDS') ?? 300,
    );
    this.maxUploadSizeBytes = Number(
      this.configService.get<string>('MAX_UPLOAD_SIZE_BYTES') ?? 10485760,
    );

    this.s3Client = new S3Client({
      region: this.configService.get<string>('S3_REGION') || 'us-east-1',
      endpoint: this.configService.get<string>('S3_ENDPOINT') || undefined,
      forcePathStyle:
        this.configService.get<string>('S3_FORCE_PATH_STYLE') === 'true',
      credentials: {
        accessKeyId:
          this.configService.get<string>('S3_ACCESS_KEY') || 'minioadmin',
        secretAccessKey:
          this.configService.get<string>('S3_SECRET_KEY') || 'minioadmin',
      },
    });
  }

  async createUploadIntent(dto: CreateUploadIntentDto, user: AuthenticatedUser) {
    const allowedExts = ALLOWED_MIME_EXTENSIONS[dto.mimeType];
    if (!allowedExts) {
      throw new BadRequestException(`Unsupported MIME type: ${dto.mimeType}`);
    }

    const ext = path.extname(dto.fileName).toLowerCase();
    if (!allowedExts.includes(ext)) {
      throw new BadRequestException(
        `File extension ${ext} does not match MIME type ${dto.mimeType}`,
      );
    }

    if (dto.sizeBytes > this.maxUploadSizeBytes) {
      throw new BadRequestException(
        `File size exceeds limit of ${this.maxUploadSizeBytes} bytes`,
      );
    }

    const storageKey = `uploads/${user.id}/${randomUUID()}${ext}`;
    const fileObject = await this.prisma.fileObject.create({
      data: {
        storageKey,
        originalName: dto.fileName,
        mimeType: dto.mimeType,
        sizeBytes: dto.sizeBytes,
        checksum: 'pending',
        accessScope: dto.accessScope ?? FileAccessScope.AUTHENTICATED,
        scanStatus: FileScanStatus.PENDING,
        ownerId: user.id,
      },
    });

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      ContentType: dto.mimeType,
      ContentLength: dto.sizeBytes,
    });
    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: this.signedUrlExpiresSeconds,
    });

    return {
      fileObjectId: fileObject.id,
      storageKey,
      uploadUrl,
      expiresInSeconds: this.signedUrlExpiresSeconds,
    };
  }

  async completeUpload(dto: CompleteUploadDto, user: AuthenticatedUser) {
    const file = await this.prisma.fileObject.findUnique({
      where: { id: dto.fileObjectId },
    });
    if (!file) throw new NotFoundException('File object not found');
    if (file.ownerId !== user.id) {
      throw new ForbiddenException('You do not own this upload');
    }

    if (dto.magicBytesHex) {
      const expectedPrefixes = MAGIC_BYTES_PREFIX[file.mimeType] ?? [];
      const normalized = dto.magicBytesHex.toLowerCase();
      if (
        expectedPrefixes.length > 0 &&
        !expectedPrefixes.some((prefix) => normalized.startsWith(prefix))
      ) {
        await this.prisma.fileObject.update({
          where: { id: file.id },
          data: { scanStatus: FileScanStatus.INFECTED },
        });
        throw new BadRequestException('File signature does not match declared MIME type');
      }
    }

    // Malware scanning integration point (ClamAV / external scanner in prod)
    const updated = await this.prisma.fileObject.update({
      where: { id: file.id },
      data: {
        checksum: dto.checksum,
        scanStatus: FileScanStatus.CLEAN,
      },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'DOCUMENT_UPLOAD_COMPLETED',
      entityType: 'FileObject',
      entityId: file.id,
      metadata: { mimeType: file.mimeType, sizeBytes: file.sizeBytes },
    });

    return updated;
  }

  async getSignedDownloadUrl(
    fileId: string,
    user: AuthenticatedUser,
    ipAddress?: string,
  ) {
    const file = await this.prisma.fileObject.findUnique({
      where: { id: fileId },
      include: {
        bidDocuments: {
          include: {
            bid: {
              include: {
                tender: { include: { openingEvents: true } },
              },
            },
          },
        },
      },
    });

    if (!file) throw new NotFoundException('File not found');
    if (file.scanStatus === FileScanStatus.INFECTED) {
      throw new ForbiddenException('File failed malware verification');
    }

    const isOwner = file.ownerId === user.id;
    const isAdmin = user.roles.includes(RoleCode.SUPER_ADMIN);
    const hasExplicitConfidentialPerm = user.permissions.includes(
      'bids:read_confidential',
    );

    if (file.accessScope === FileAccessScope.CONFIDENTIAL_BID) {
      const bidDoc = file.bidDocuments[0];
      const isOpened =
        bidDoc?.bid?.tender?.openingEvents.some(
          (e) =>
            e.openedAt !== null &&
            (bidDoc.envelopeType !== 'FINANCIAL' ||
              e.stage === OpeningStage.FINANCIAL ||
              e.stage === OpeningStage.COMBINED),
        ) ?? false;

      const isAuthorizedEvaluator =
        isOpened &&
        user.roles.some((r) =>
          (
            [
              RoleCode.EVALUATION_MEMBER,
              RoleCode.PROCUREMENT_OFFICER,
              RoleCode.APPROVER,
            ] as RoleCode[]
          ).includes(r),
        );

      if (
        !isOwner &&
        !isAuthorizedEvaluator &&
        !(isAdmin && hasExplicitConfidentialPerm)
      ) {
        throw new ForbiddenException(
          'Confidential bid document cannot be accessed before authorized opening',
        );
      }
    } else if (
      file.accessScope === FileAccessScope.VENDOR_OWN &&
      !isOwner &&
      !user.roles.some((r) =>
        ([RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN] as RoleCode[]).includes(r),
      )
    ) {
      throw new ForbiddenException('Access denied to vendor document');
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: file.storageKey,
    });
    const downloadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: this.signedUrlExpiresSeconds,
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'DOCUMENT_DOWNLOADED',
      entityType: 'FileObject',
      entityId: file.id,
      severity:
        file.accessScope === FileAccessScope.CONFIDENTIAL_BID
          ? AuditSeverity.WARNING
          : AuditSeverity.INFO,
      ipAddress,
      metadata: { accessScope: file.accessScope, originalName: file.originalName },
    });

    return {
      fileId: file.id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      downloadUrl,
      expiresInSeconds: this.signedUrlExpiresSeconds,
    };
  }
}
