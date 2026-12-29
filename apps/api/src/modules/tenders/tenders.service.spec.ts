import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProcurementRequestStatus, RoleCode, TenderStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ProcurementRequestsService } from '../procurement-requests/procurement-requests.service';
import { TendersService } from './tenders.service';

describe('M3 Core Procurement Rules', () => {
  let tendersService: TendersService;
  let requestsService: ProcurementRequestsService;

  const prismaMock = {
    tender: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    procurementRequest: {
      findUnique: jest.fn(),
    },
  };

  const auditMock = { record: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TendersService,
        ProcurementRequestsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditMock },
      ],
    }).compile();

    tendersService = module.get(TendersService);
    requestsService = module.get(ProcurementRequestsService);
  });

  it('rejects invalid tender status transition (DRAFT -> COMPLETED)', async () => {
    prismaMock.tender.findUnique.mockResolvedValue({
      id: 't-1',
      status: TenderStatus.DRAFT,
      submissionDeadline: new Date(Date.now() + 86400000),
    });

    await expect(
      tendersService.transitionWithReason(
        't-1',
        TenderStatus.COMPLETED,
        { reason: 'Skip workflow' },
        'actor-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects publishing a tender with past submission deadline', async () => {
    prismaMock.tender.findUnique.mockResolvedValue({
      id: 't-1',
      status: TenderStatus.DRAFT,
      submissionDeadline: new Date(Date.now() - 1000),
    });

    await expect(tendersService.publish('t-1', 'actor-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('forbids department representative from reading another department request', async () => {
    prismaMock.procurementRequest.findUnique.mockResolvedValue({
      id: 'pr-1',
      departmentId: 'dept-B',
      status: ProcurementRequestStatus.DRAFT,
    });

    await expect(
      requestsService.findOne('pr-1', {
        id: 'u-1',
        email: 'rep@deptA.edu',
        username: 'repA',
        fullName: 'Rep A',
        roles: [RoleCode.DEPARTMENT_REP],
        permissions: [],
        departmentIds: ['dept-A'],
        vendorId: null,
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});
