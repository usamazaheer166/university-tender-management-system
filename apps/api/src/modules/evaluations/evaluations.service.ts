import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalStatus,
  AuditSeverity,
  BidEvaluationStatus,
  BidStatus,
  EvaluationCriterionStage,
  OpeningStage,
  RoleCode,
  TenderStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  ConflictDeclarationDto,
  CreateCommitteeDto,
  CreateEvaluationCriterionDto,
  CreateRecommendationDto,
  SubmitBidEvaluationDto,
} from './dto/evaluations.dto';

@Injectable()
export class EvaluationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async createCommittee(
    tenderId: string,
    dto: CreateCommitteeDto,
    actorId: string,
  ) {
    const tender = await this.prisma.tender.findUnique({ where: { id: tenderId } });
    if (!tender) throw new NotFoundException('Tender not found');

    const committee = await this.prisma.evaluationCommittee.create({
      data: {
        tenderId,
        name: dto.name,
        members: {
          create: dto.members.map((m) => ({
            userId: m.userId,
            memberRole: m.memberRole ?? 'MEMBER',
          })),
        },
      },
      include: { members: true },
    });

    await this.auditLogs.record({
      actorId,
      action: 'EVALUATION_COMMITTEE_CREATED',
      entityType: 'EvaluationCommittee',
      entityId: committee.id,
      metadata: { tenderId, memberCount: dto.members.length },
    });

    return committee;
  }

  listCommittees(tenderId?: string) {
    return this.prisma.evaluationCommittee.findMany({
      where: tenderId ? { tenderId } : undefined,
      include: {
        members: {
          include: { user: { select: { id: true, fullName: true, email: true } } },
        },
      },
    });
  }

  async declareConflict(
    committeeId: string,
    dto: ConflictDeclarationDto,
    userId: string,
  ) {
    const member = await this.prisma.committeeMember.findUnique({
      where: { committeeId_userId: { committeeId, userId } },
    });
    if (!member) {
      throw new ForbiddenException('You are not assigned to this committee');
    }

    const declaration = await this.prisma.conflictDeclaration.upsert({
      where: { committeeId_userId: { committeeId, userId } },
      update: { hasConflict: dto.hasConflict, details: dto.details },
      create: {
        committeeId,
        userId,
        hasConflict: dto.hasConflict,
        details: dto.details,
      },
    });

    await this.auditLogs.record({
      actorId: userId,
      action: 'CONFLICT_OF_INTEREST_DECLARED',
      entityType: 'EvaluationCommittee',
      entityId: committeeId,
      severity: dto.hasConflict ? AuditSeverity.WARNING : AuditSeverity.INFO,
      metadata: { hasConflict: dto.hasConflict },
    });

    return declaration;
  }

  addCriterion(tenderId: string, dto: CreateEvaluationCriterionDto) {
    return this.prisma.evaluationCriterion.create({
      data: {
        tenderId,
        stage: dto.stage,
        name: dto.name,
        guidance: dto.guidance,
        weight: dto.weight,
        maxScore: dto.maxScore,
        passThreshold: dto.passThreshold,
      },
    });
  }

  async scoreBid(
    bidId: string,
    dto: SubmitBidEvaluationDto,
    evaluatorId: string,
  ) {
    const bid = await this.prisma.bid.findUnique({
      where: { id: bidId },
      include: { tender: { include: { openingEvents: true, criteria: true } } },
    });
    if (!bid) throw new NotFoundException('Bid not found');

    const member = await this.prisma.committeeMember.findUnique({
      where: {
        committeeId_userId: { committeeId: dto.committeeId, userId: evaluatorId },
      },
    });
    if (!member) {
      throw new ForbiddenException(
        'Only assigned committee members can evaluate this tender',
      );
    }

    const conflict = await this.prisma.conflictDeclaration.findUnique({
      where: {
        committeeId_userId: { committeeId: dto.committeeId, userId: evaluatorId },
      },
    });
    if (!conflict) {
      throw new BadRequestException(
        'Conflict-of-interest declaration is required before scoring',
      );
    }
    if (conflict.hasConflict) {
      throw new ForbiddenException(
        'Members with a declared conflict of interest cannot score bids',
      );
    }

    const criteriaMap = new Map(bid.tender.criteria.map((c) => [c.id, c]));
    let technicalScore = 0;
    let financialScore = 0;
    let passedTechnical = true;

    const hasFinancialScores = dto.scores.some(
      (s) => criteriaMap.get(s.criterionId)?.stage === EvaluationCriterionStage.FINANCIAL,
    );
    if (hasFinancialScores) {
      const financialOpened = bid.tender.openingEvents.some(
        (e) =>
          e.openedAt !== null &&
          (e.stage === OpeningStage.FINANCIAL ||
            e.stage === OpeningStage.COMBINED),
      );
      if (!financialOpened) {
        throw new ForbiddenException(
          'Financial evaluation is not allowed before authorized financial opening',
        );
      }
    }

    for (const s of dto.scores) {
      const criterion = criteriaMap.get(s.criterionId);
      if (!criterion) {
        throw new BadRequestException(`Unknown criterion ${s.criterionId}`);
      }
      if (s.score > Number(criterion.maxScore)) {
        throw new BadRequestException(
          `Score for ${criterion.name} exceeds maxScore ${criterion.maxScore}`,
        );
      }
      const weighted = (s.score / Number(criterion.maxScore)) * Number(criterion.weight);
      if (criterion.stage === EvaluationCriterionStage.TECHNICAL) {
        technicalScore += weighted;
        if (
          criterion.passThreshold !== null &&
          s.score < Number(criterion.passThreshold)
        ) {
          passedTechnical = false;
        }
      } else {
        financialScore += weighted;
      }
    }

    const evaluation = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.bidEvaluation.findUnique({
        where: { bidId_evaluatorId: { bidId, evaluatorId } },
      });
      if (existing && existing.status === BidEvaluationStatus.FINALIZED) {
        throw new BadRequestException('Evaluation is already finalized and locked');
      }

      const evalRecord = await tx.bidEvaluation.upsert({
        where: { bidId_evaluatorId: { bidId, evaluatorId } },
        update: {
          technicalScore,
          financialScore,
          totalScore: technicalScore + financialScore,
          passedTechnical,
          status: BidEvaluationStatus.SUBMITTED,
        },
        create: {
          bidId,
          committeeId: dto.committeeId,
          evaluatorId,
          technicalScore,
          financialScore,
          totalScore: technicalScore + financialScore,
          passedTechnical,
          status: BidEvaluationStatus.SUBMITTED,
        },
      });

      await tx.evaluationScore.deleteMany({
        where: { bidEvaluationId: evalRecord.id },
      });
      await tx.evaluationScore.createMany({
        data: dto.scores.map((s) => ({
          bidEvaluationId: evalRecord.id,
          criterionId: s.criterionId,
          score: s.score,
          comment: s.comment,
        })),
      });

      if (dto.comment) {
        await tx.evaluationComment.create({
          data: {
            bidEvaluationId: evalRecord.id,
            authorId: evaluatorId,
            comment: dto.comment,
          },
        });
      }

      return evalRecord;
    });

    await this.auditLogs.record({
      actorId: evaluatorId,
      action: 'BID_EVALUATION_SUBMITTED',
      entityType: 'BidEvaluation',
      entityId: evaluation.id,
      metadata: { bidId, technicalScore, financialScore, passedTechnical },
    });

    return evaluation;
  }

  async finalizeEvaluation(id: string, actorId: string) {
    const evalRecord = await this.prisma.bidEvaluation.findUnique({
      where: { id },
    });
    if (!evalRecord) throw new NotFoundException('Bid evaluation not found');
    if (evalRecord.evaluatorId !== actorId) {
      throw new ForbiddenException('Only the assigned evaluator can finalize');
    }

    const finalized = await this.prisma.$transaction([
      this.prisma.bidEvaluation.update({
        where: { id },
        data: { status: BidEvaluationStatus.FINALIZED, finalizedAt: new Date() },
      }),
      this.prisma.bid.update({
        where: { id: evalRecord.bidId },
        data: {
          status: evalRecord.passedTechnical
            ? BidStatus.TECHNICALLY_QUALIFIED
            : BidStatus.TECHNICALLY_DISQUALIFIED,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'BID_EVALUATION_FINALIZED',
      entityType: 'BidEvaluation',
      entityId: id,
    });

    return finalized[0];
  }

  async createRecommendation(
    tenderId: string,
    dto: CreateRecommendationDto,
    actorId: string,
  ) {
    const recommendation = await this.prisma.$transaction(async (tx) => {
      const rec = await tx.evaluationRecommendation.upsert({
        where: {
          tenderId_committeeId: { tenderId, committeeId: dto.committeeId },
        },
        update: {
          recommendedBidId: dto.recommendedBidId,
          rationale: dto.rationale,
          isLocked: true,
          finalizedAt: new Date(),
        },
        create: {
          tenderId,
          committeeId: dto.committeeId,
          recommendedBidId: dto.recommendedBidId,
          rationale: dto.rationale,
          isLocked: true,
          finalizedAt: new Date(),
        },
      });

      await tx.tender.update({
        where: { id: tenderId },
        data: { status: TenderStatus.PENDING_AWARD_APPROVAL },
      });

      const existingWorkflow = await tx.approvalWorkflow.findUnique({
        where: { tenderId },
      });
      if (!existingWorkflow) {
        await tx.approvalWorkflow.create({
          data: {
            tenderId,
            status: ApprovalStatus.SUBMITTED_FOR_APPROVAL,
            steps: {
              create: {
                stepOrder: 1,
                requiredRole: RoleCode.APPROVER,
              },
            },
          },
        });
      }

      return rec;
    });

    await this.auditLogs.record({
      actorId,
      action: 'EVALUATION_RECOMMENDATION_SUBMITTED',
      entityType: 'EvaluationRecommendation',
      entityId: recommendation.id,
      metadata: { tenderId, recommendedBidId: dto.recommendedBidId },
    });

    return recommendation;
  }
}
