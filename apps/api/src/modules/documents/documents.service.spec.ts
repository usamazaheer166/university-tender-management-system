import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { FileAccessScope, FileScanStatus, RoleCode } from '@prisma/client';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { DocumentsService } from './documents.service';

describe('DocumentsService Security', () => {
  let service: DocumentsService;

  const user: AuthenticatedUser = {
    id: 'u-1',
    email: 'u1@example.com',
    username: 'u1',
    fullName: 'User One',
    roles: [RoleCode.VENDOR],
    permissions: [],
    departmentIds: [],
    vendorId: 'v-1',
  };

  const prismaMock = {
    fileObject: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const auditMock = { record: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(undefined) },
        },
        { provide: AuditLogsService, useValue: auditMock },
      ],
    }).compile();

    service = module.get(DocumentsService);
  });

  it('rejects disallowed MIME type or mismatched extension', async () => {
    await expect(
      service.createUploadIntent(
        {
          fileName: 'malware.exe',
          mimeType: 'application/x-msdownload',
          sizeBytes: 1024,
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createUploadIntent(
        {
          fileName: 'fake.exe',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid magic-byte signature on upload completion', async () => {
    prismaMock.fileObject.findUnique.mockResolvedValue({
      id: 'f-1',
      ownerId: 'u-1',
      mimeType: 'application/pdf',
    });

    await expect(
      service.completeUpload(
        {
          fileObjectId: 'f-1',
          checksum: 'abc',
          magicBytesHex: '4d5a9000', // MZ executable header disguised as PDF
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks unauthorized download of confidential bid file before opening', async () => {
    prismaMock.fileObject.findUnique.mockResolvedValue({
      id: 'f-2',
      ownerId: 'other-vendor-user',
      accessScope: FileAccessScope.CONFIDENTIAL_BID,
      scanStatus: FileScanStatus.CLEAN,
      bidDocuments: [
        {
          envelopeType: 'FINANCIAL',
          bid: { tender: { openingEvents: [] } },
        },
      ],
    });

    await expect(service.getSignedDownloadUrl('f-2', user)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
