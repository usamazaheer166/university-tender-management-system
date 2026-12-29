import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BidStatus, RoleCode, TenderStatus, VendorStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { BidsService } from './bids.service';

describe('BidsService Security & Deadline Rules', () => {
  let service: BidsService;

  const vendorUser: AuthenticatedUser = {
    id: 'user-v1',
    email: 'v1@example.com',
    username: 'v1',
    fullName: 'Vendor One',
    roles: [RoleCode.VENDOR],
    permissions: [],
    departmentIds: [],
    vendorId: 'vendor-1',
  };

  const prismaMock = {
    vendor: { findUnique: jest.fn() },
    tender: { findUnique: jest.fn() },
    bid: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  };

  const auditMock = { record: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BidsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditMock },
      ],
    }).compile();

    service = module.get(BidsService);
  });

  it('rejects late bid submission using backend server time', async () => {
    prismaMock.$transaction.mockImplementation(async (cb) => {
      const tx = {
        bid: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'bid-1',
            tenderId: 't-1',
            status: BidStatus.DRAFT,
            eligibilityConfirmed: true,
            technicalResponse: { id: 'tr-1' },
            financialLines: [{ id: 'fl-1' }],
            vendor: { userId: 'user-v1' },
            tender: {
              status: TenderStatus.OPEN,
              submissionDeadline: new Date(Date.now() - 5000),
              referenceNumber: 'UNI/PROC/2026/0001',
            },
          }),
        },
      };
      return cb(tx);
    });

    await expect(service.submit('bid-1', vendorUser)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects duplicate bid start after submission', async () => {
    prismaMock.vendor.findUnique.mockResolvedValue({
      id: 'vendor-1',
      status: VendorStatus.VERIFIED,
    });
    prismaMock.tender.findUnique.mockResolvedValue({
      id: 't-1',
      status: TenderStatus.OPEN,
      submissionDeadline: new Date(Date.now() + 86400000),
    });
    prismaMock.bid.findUnique.mockResolvedValue({
      id: 'bid-1',
      status: BidStatus.RECEIVED_LOCKED,
    });

    await expect(service.startBid('t-1', vendorUser)).rejects.toThrow(
      ConflictException,
    );
  });

  it('prevents a vendor from reading a competitor bid', async () => {
    prismaMock.bid.findUnique.mockResolvedValue({
      id: 'bid-other',
      vendor: { id: 'vendor-2', userId: 'user-v2', companyName: 'Competitor' },
      tender: { openingEvents: [] },
      documents: [],
    });

    await expect(service.findOne('bid-other', vendorUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('hides financial lines from staff before financial opening', async () => {
    prismaMock.bid.findUnique.mockResolvedValue({
      id: 'bid-1',
      totalFinancialAmount: 50000,
      vendor: { id: 'vendor-1', userId: 'user-v1', companyName: 'V1' },
      tender: {
        openingEvents: [{ stage: 'TECHNICAL', openedAt: new Date() }],
      },
      financialLines: [{ id: 'fl-1', unitPrice: 5000 }],
      documents: [
        { envelopeType: 'TECHNICAL', fileObjectId: 'f1' },
        { envelopeType: 'FINANCIAL', fileObjectId: 'f2' },
      ],
    });

    const result = await service.findOne('bid-1', {
      id: 'eval-1',
      email: 'eval@uni.edu',
      username: 'eval',
      fullName: 'Evaluator',
      roles: [RoleCode.EVALUATION_MEMBER],
      permissions: [],
      departmentIds: [],
      vendorId: null,
    });

    expect(result.totalFinancialAmount).toBeNull();
    expect(result.financialLines).toEqual([]);
    expect(result.documents).toHaveLength(1);
  });
});
