import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EvaluationCriterionStage } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ApprovalsService } from '../approvals/approvals.service';
import { EvaluationsService } from './evaluations.service';

describe('Evaluations & Approvals Rules', () => {
  let evalService: EvaluationsService;
  let approvalsService: ApprovalsService;

  const prismaMock = {
    bid: { findUnique: jest.fn() },
    committeeMember: { findUnique: jest.fn() },
    conflictDeclaration: { findUnique: jest.fn() },
    approvalWorkflow: { findUnique: jest.fn() },
  };

  const auditMock = { record: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationsService,
        ApprovalsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditMock },
      ],
    }).compile();

    evalService = module.get(EvaluationsService);
    approvalsService = module.get(ApprovalsService);
  });

  it('forbids non-assigned user from scoring a bid', async () => {
    prismaMock.bid.findUnique.mockResolvedValue({
      id: 'b-1',
      tender: { openingEvents: [], criteria: [] },
    });
    prismaMock.committeeMember.findUnique.mockResolvedValue(null);

    await expect(
      evalService.scoreBid(
        'b-1',
        { committeeId: 'c-1', scores: [{ criterionId: 'cr-1', score: 80 }] },
        'outsider-user',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('forbids financial scoring before financial opening', async () => {
    prismaMock.bid.findUnique.mockResolvedValue({
      id: 'b-1',
      tender: {
        openingEvents: [{ stage: 'TECHNICAL', openedAt: new Date() }],
        criteria: [
          {
            id: 'cr-fin',
            stage: EvaluationCriterionStage.FINANCIAL,
            maxScore: 100,
            weight: 30,
          },
        ],
      },
    });
    prismaMock.committeeMember.findUnique.mockResolvedValue({ id: 'cm-1' });
    prismaMock.conflictDeclaration.findUnique.mockResolvedValue({
      hasConflict: false,
    });

    await expect(
      evalService.scoreBid(
        'b-1',
        { committeeId: 'c-1', scores: [{ criterionId: 'cr-fin', score: 90 }] },
        'eval-user',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects issuing an award when approval workflow is not APPROVED', async () => {
    prismaMock.approvalWorkflow.findUnique.mockResolvedValue({
      id: 'aw-1',
      status: 'SUBMITTED_FOR_APPROVAL',
    });

    await expect(
      approvalsService.issueAward(
        't-1',
        {
          winningVendorId: 'v-1',
          winningBidId: 'b-1',
          awardAmount: 10000,
          rationale: 'Attempt unapproved award',
        },
        'officer-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
