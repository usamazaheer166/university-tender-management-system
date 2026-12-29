import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditSeverity, Prisma, RoleCode, VendorStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AddVendorDocumentDto,
  UpdateVendorProfileDto,
  VendorDecisionDto,
} from './dto/vendors.dto';

@Injectable()
export class VendorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async findAll(params: {
    page: number;
    pageSize: number;
    status?: VendorStatus;
    search?: string;
  }) {
    const where: Prisma.VendorWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { companyName: { contains: params.search, mode: 'insensitive' } },
              {
                registrationNumber: {
                  contains: params.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const [vendors, totalItems] = await this.prisma.$transaction([
      this.prisma.vendor.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          _count: { select: { bids: true, contracts: true, documents: true } },
        },
      }),
      this.prisma.vendor.count({ where }),
    ]);

    return {
      data: vendors,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / params.pageSize),
      },
    };
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: {
        documents: { include: { fileObject: true } },
        categories: { include: { category: true } },
      },
    });
    if (!vendor) throw new NotFoundException('Vendor not found');

    const isStaff = user.roles.some((r) =>
      (
        [
          RoleCode.PROCUREMENT_OFFICER,
          RoleCode.APPROVER,
          RoleCode.SUPER_ADMIN,
        ] as RoleCode[]
      ).includes(r),
    );
    if (!isStaff && vendor.userId !== user.id) {
      throw new ForbiddenException('You can only access your own vendor profile');
    }

    return vendor;
  }

  async updateProfile(
    id: string,
    dto: UpdateVendorProfileDto,
    user: AuthenticatedUser,
  ) {
    const vendor = await this.findOne(id, user);
    if (vendor.userId !== user.id && !user.roles.includes(RoleCode.SUPER_ADMIN)) {
      throw new ForbiddenException('Only the vendor owner can update this profile');
    }

    return this.prisma.vendor.update({
      where: { id },
      data: {
        ...(dto.companyName !== undefined ? { companyName: dto.companyName } : {}),
        ...(dto.address !== undefined ? { address: dto.address } : {}),
        ...(dto.contactName !== undefined ? { contactName: dto.contactName } : {}),
        ...(dto.contactPhone !== undefined ? { contactPhone: dto.contactPhone } : {}),
      },
    });
  }

  async addDocument(
    id: string,
    dto: AddVendorDocumentDto,
    user: AuthenticatedUser,
  ) {
    const vendor = await this.findOne(id, user);
    if (vendor.userId !== user.id) {
      throw new ForbiddenException('Only the vendor owner can upload verification documents');
    }

    return this.prisma.vendorDocument.create({
      data: {
        vendorId: id,
        fileObjectId: dto.fileObjectId,
        documentType: dto.documentType,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async setVerificationStatus(
    id: string,
    status: VendorStatus,
    dto: VendorDecisionDto,
    actorId: string,
  ) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found');

    const updated = await this.prisma.vendor.update({
      where: { id },
      data: {
        status,
        reviewerNotes: dto.reason,
        ...(dto.verificationExpiryAt
          ? { verificationExpiryAt: new Date(dto.verificationExpiryAt) }
          : {}),
      },
    });

    await this.auditLogs.record({
      actorId,
      action: `VENDOR_${status}`,
      entityType: 'Vendor',
      entityId: id,
      severity:
        status === VendorStatus.SUSPENDED || status === VendorStatus.REJECTED
          ? AuditSeverity.WARNING
          : AuditSeverity.INFO,
      metadata: { reason: dto.reason },
    });

    return updated;
  }

  async getParticipationHistory(id: string, user: AuthenticatedUser) {
    await this.findOne(id, user);
    return this.prisma.bid.findMany({
      where: { vendorId: id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        tender: {
          select: {
            id: true,
            referenceNumber: true,
            title: true,
            status: true,
            submissionDeadline: true,
          },
        },
        submissionReceipt: true,
      },
    });
  }
}
