import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalDecisionType,
  ApprovalStatus,
  ApprovalStepStatus,
  AuditSeverity,
  BidStatus,
  TenderStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ApprovalActionDto, CreateAwardDto } from './dto/approvals.dto';

@Injectable()
export class ApprovalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findQueue() {
    return this.prisma.approvalWorkflow.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        tender: {
          select: {
            id: true,
            referenceNumber: true,
            title: true,
            estimatedBudget: true,
            status: true,
          },
        },
        steps: { include: { decisions: true } },
      },
    });
  }

  async decide(
    workflowId: string,
    decision: ApprovalDecisionType,
    dto: ApprovalActionDto,
    approverId: string,
  ) {
    const workflow = await this.prisma.approvalWorkflow.findUnique({
      where: { id: workflowId },
      include: { steps: { orderBy: { stepOrder: 'asc' } } },
    });
    if (!workflow) throw new NotFoundException('Approval workflow not found');

    const pendingStep = workflow.steps.find(
      (s) => s.status === ApprovalStepStatus.PENDING,
    );
    if (!pendingStep) {
      throw new BadRequestException('No pending approval step found');
    }

    const nextWorkflowStatus =
      decision === ApprovalDecisionType.APPROVE
        ? ApprovalStatus.APPROVED
        : decision === ApprovalDecisionType.REJECT
          ? ApprovalStatus.REJECTED
          : ApprovalStatus.RETURNED_FOR_REVISION;

    const nextStepStatus =
      decision === ApprovalDecisionType.APPROVE
        ? ApprovalStepStatus.APPROVED
        : decision === ApprovalDecisionType.REJECT
          ? ApprovalStepStatus.REJECTED
          : ApprovalStepStatus.RETURNED;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.approvalDecision.create({
        data: {
          stepId: pendingStep.id,
          approverId,
          decision,
          reason: dto.reason,
        },
      });

      await tx.approvalStep.update({
        where: { id: pendingStep.id },
        data: { status: nextStepStatus },
      });

      return tx.approvalWorkflow.update({
        where: { id: workflowId },
        data: { status: nextWorkflowStatus },
      });
    });

    await this.auditLogs.record({
      actorId: approverId,
      action: `APPROVAL_${decision}`,
      entityType: 'ApprovalWorkflow',
      entityId: workflowId,
      severity:
        decision === ApprovalDecisionType.REJECT
          ? AuditSeverity.WARNING
          : AuditSeverity.INFO,
      metadata: { reason: dto.reason },
    });

    return updated;
  }

  async issueAward(tenderId: string, dto: CreateAwardDto, actorId: string) {
    const workflow = await this.prisma.approvalWorkflow.findUnique({
      where: { tenderId },
    });
    if (!workflow || workflow.status !== ApprovalStatus.APPROVED) {
      throw new BadRequestException(
        'Tender cannot be awarded without an APPROVED approval workflow',
      );
    }

    const award = await this.prisma.$transaction(async (tx) => {
      const createdAward = await tx.tenderAward.create({
        data: {
          tenderId,
          winningVendorId: dto.winningVendorId,
          winningBidId: dto.winningBidId,
          awardAmount: dto.awardAmount,
          rationale: dto.rationale,
          conditions: dto.conditions,
        },
      });

      await tx.awardNotice.create({
        data: {
          tenderAwardId: createdAward.id,
          noticeNumber: `AWD-${Date.now()}`,
          content: `Award issued for amount ${dto.awardAmount}. Rationale: ${dto.rationale}`,
          isPublic: false,
        },
      });

      await tx.bid.update({
        where: { id: dto.winningBidId },
        data: { status: BidStatus.ACCEPTED },
      });

      await tx.tender.update({
        where: { id: tenderId },
        data: { status: TenderStatus.AWARDED },
      });

      return createdAward;
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_AWARDED',
      entityType: 'TenderAward',
      entityId: award.id,
      metadata: { tenderId, winningVendorId: dto.winningVendorId, awardAmount: dto.awardAmount },
    });

    return award;
  }

  async publishAwardNotice(awardId: string, actorId: string) {
    const notice = await this.prisma.awardNotice.findUnique({
      where: { tenderAwardId: awardId },
      include: { tenderAward: true },
    });
    if (!notice) throw new NotFoundException('Award notice not found');

    const [updatedNotice] = await this.prisma.$transaction([
      this.prisma.awardNotice.update({
        where: { id: notice.id },
        data: { isPublic: true, publishedAt: new Date() },
      }),
      this.prisma.approvalWorkflow.update({
        where: { tenderId: notice.tenderAward.tenderId },
        data: { status: ApprovalStatus.AWARD_PUBLISHED },
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'AWARD_NOTICE_PUBLISHED',
      entityType: 'AwardNotice',
      entityId: notice.id,
    });

    return updatedNotice;
  }

  listPublicAwards() {
    return this.prisma.awardNotice.findMany({
      where: { isPublic: true },
      orderBy: { publishedAt: 'desc' },
      include: {
        tenderAward: {
          include: {
            tender: { select: { id: true, referenceNumber: true, title: true } },
            winningVendor: { select: { id: true, companyName: true } },
          },
        },
      },
    });
  }
}
