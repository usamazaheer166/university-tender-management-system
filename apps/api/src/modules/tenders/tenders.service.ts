import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditSeverity,
  EvaluationMethod,
  Prisma,
  TenderStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AmendTenderDto,
  CreateTenderDto,
  ExtendTenderDeadlineDto,
  TenderActionReasonDto,
  UpdateTenderDto,
} from './dto/tenders.dto';

const PUBLIC_TENDER_STATUSES: TenderStatus[] = [
  TenderStatus.PUBLISHED,
  TenderStatus.OPEN,
  TenderStatus.CLOSED,
  TenderStatus.OPENING,
  TenderStatus.UNDER_EVALUATION,
  TenderStatus.PENDING_AWARD_APPROVAL,
  TenderStatus.AWARDED,
  TenderStatus.CONTRACT_ACTIVE,
  TenderStatus.COMPLETED,
];

const ALLOWED_TENDER_TRANSITIONS: Record<TenderStatus, TenderStatus[]> = {
  [TenderStatus.DRAFT]: [
    TenderStatus.PENDING_APPROVAL,
    TenderStatus.PUBLISHED,
    TenderStatus.OPEN,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.PENDING_APPROVAL]: [
    TenderStatus.SCHEDULED,
    TenderStatus.PUBLISHED,
    TenderStatus.OPEN,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.SCHEDULED]: [
    TenderStatus.PUBLISHED,
    TenderStatus.OPEN,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.PUBLISHED]: [
    TenderStatus.OPEN,
    TenderStatus.CLOSED,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.OPEN]: [
    TenderStatus.CLOSED,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.CLOSED]: [
    TenderStatus.OPENING,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.OPENING]: [
    TenderStatus.UNDER_EVALUATION,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.UNDER_EVALUATION]: [
    TenderStatus.PENDING_AWARD_APPROVAL,
    TenderStatus.SUSPENDED,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.PENDING_AWARD_APPROVAL]: [
    TenderStatus.AWARDED,
    TenderStatus.UNDER_EVALUATION,
    TenderStatus.CANCELLED,
  ],
  [TenderStatus.AWARDED]: [TenderStatus.CONTRACT_ACTIVE, TenderStatus.CANCELLED],
  [TenderStatus.CONTRACT_ACTIVE]: [TenderStatus.COMPLETED],
  [TenderStatus.COMPLETED]: [],
  [TenderStatus.CANCELLED]: [],
  [TenderStatus.SUSPENDED]: [TenderStatus.OPEN, TenderStatus.CANCELLED],
};

@Injectable()
export class TendersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  assertTransition(from: TenderStatus, to: TenderStatus): void {
    const allowed = ALLOWED_TENDER_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Invalid tender status transition from ${from} to ${to}`,
      );
    }
  }

  async findAllPublic(params: {
    page: number;
    pageSize: number;
    search?: string;
    departmentId?: string;
    categoryId?: string;
    status?: TenderStatus;
  }) {
    const statusFilter =
      params.status && PUBLIC_TENDER_STATUSES.includes(params.status)
        ? params.status
        : { in: PUBLIC_TENDER_STATUSES };

    const where: Prisma.TenderWhereInput = {
      status: statusFilter,
      ...(params.departmentId ? { departmentId: params.departmentId } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              {
                referenceNumber: {
                  contains: params.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const [tenders, totalItems] = await this.prisma.$transaction([
      this.prisma.tender.findMany({
        where,
        orderBy: { submissionDeadline: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          department: { select: { id: true, code: true, name: true } },
          category: { select: { id: true, code: true, name: true } },
        },
      }),
      this.prisma.tender.count({ where }),
    ]);

    return {
      data: tenders,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / params.pageSize),
      },
    };
  }

  async findAllAdmin(params: {
    page: number;
    pageSize: number;
    status?: TenderStatus;
    departmentId?: string;
    search?: string;
  }) {
    const where: Prisma.TenderWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.departmentId ? { departmentId: params.departmentId } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              {
                referenceNumber: {
                  contains: params.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const [tenders, totalItems] = await this.prisma.$transaction([
      this.prisma.tender.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          department: { select: { id: true, code: true, name: true } },
          category: { select: { id: true, code: true, name: true } },
        },
      }),
      this.prisma.tender.count({ where }),
    ]);

    return {
      data: tenders,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / params.pageSize),
      },
    };
  }

  async findOne(id: string) {
    const tender = await this.prisma.tender.findUnique({
      where: { id },
      include: {
        department: true,
        category: true,
        items: true,
        requirements: true,
        eligibilityRules: true,
        amendments: { orderBy: { amendmentNumber: 'asc' } },
        documents: {
          where: { isPublic: true },
          include: { fileObject: true },
        },
      },
    });
    if (!tender) throw new NotFoundException('Tender not found');
    return tender;
  }

  async create(dto: CreateTenderDto, actorId: string) {
    const year = new Date().getUTCFullYear();
    const count = await this.prisma.tender.count();
    const referenceNumber = `UNI/PROC/${year}/${String(count + 1).padStart(4, '0')}`;

    const tender = await this.prisma.tender.create({
      data: {
        referenceNumber,
        departmentId: dto.departmentId,
        categoryId: dto.categoryId,
        createdById: actorId,
        title: dto.title,
        description: dto.description,
        procurementType: dto.procurementType,
        evaluationMethod: dto.evaluationMethod ?? EvaluationMethod.TWO_ENVELOPE,
        estimatedBudget: dto.estimatedBudget,
        clarificationDeadline: dto.clarificationDeadline
          ? new Date(dto.clarificationDeadline)
          : null,
        submissionDeadline: new Date(dto.submissionDeadline),
        openingAt: dto.openingAt ? new Date(dto.openingAt) : null,
        validityDays: dto.validityDays ?? 90,
        status: TenderStatus.DRAFT,
        items: dto.items
          ? { create: dto.items }
          : undefined,
        requirements: dto.requirements
          ? { create: dto.requirements }
          : undefined,
        eligibilityRules: dto.eligibilityRules
          ? { create: dto.eligibilityRules }
          : undefined,
        timelineEvents: {
          create: {
            eventType: 'CREATED',
            toStatus: TenderStatus.DRAFT,
            actorId,
          },
        },
      },
      include: { items: true, requirements: true, eligibilityRules: true },
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_CREATED',
      entityType: 'Tender',
      entityId: tender.id,
      metadata: { referenceNumber },
    });

    return tender;
  }

  async update(id: string, dto: UpdateTenderDto, actorId: string) {
    const tender = await this.findOne(id);
    if (tender.status !== TenderStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT tenders can be edited directly');
    }

    const updated = await this.prisma.tender.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.estimatedBudget !== undefined
          ? { estimatedBudget: dto.estimatedBudget }
          : {}),
        ...(dto.clarificationDeadline !== undefined
          ? { clarificationDeadline: new Date(dto.clarificationDeadline) }
          : {}),
        ...(dto.submissionDeadline !== undefined
          ? { submissionDeadline: new Date(dto.submissionDeadline) }
          : {}),
        ...(dto.openingAt !== undefined
          ? { openingAt: new Date(dto.openingAt) }
          : {}),
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_UPDATED',
      entityType: 'Tender',
      entityId: id,
    });

    return updated;
  }

  async publish(id: string, actorId: string) {
    const tender = await this.findOne(id);
    this.assertTransition(tender.status, TenderStatus.OPEN);

    if (tender.submissionDeadline <= new Date()) {
      throw new BadRequestException(
        'Submission deadline must be in the future to publish',
      );
    }

    const updated = await this.prisma.tender.update({
      where: { id },
      data: {
        status: TenderStatus.OPEN,
        publishedAt: new Date(),
        timelineEvents: {
          create: {
            eventType: 'PUBLISHED',
            fromStatus: tender.status,
            toStatus: TenderStatus.OPEN,
            actorId,
          },
        },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_PUBLISHED',
      entityType: 'Tender',
      entityId: id,
      metadata: { referenceNumber: tender.referenceNumber },
    });

    return updated;
  }

  async amend(id: string, dto: AmendTenderDto, actorId: string) {
    const tender = await this.findOne(id);
    if (
      tender.status !== TenderStatus.PUBLISHED &&
      tender.status !== TenderStatus.OPEN
    ) {
      throw new BadRequestException(
        'Only PUBLISHED or OPEN tenders can be amended',
      );
    }

    const amendmentCount = await this.prisma.tenderAmendment.count({
      where: { tenderId: id },
    });

    const newDeadline = dto.newDeadline ? new Date(dto.newDeadline) : undefined;
    if (newDeadline && newDeadline <= new Date()) {
      throw new BadRequestException('New deadline must be in the future');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const amendment = await tx.tenderAmendment.create({
        data: {
          tenderId: id,
          amendmentNumber: amendmentCount + 1,
          summary: dto.summary,
          previousDeadline: newDeadline ? tender.submissionDeadline : null,
          newDeadline: newDeadline ?? null,
          createdById: actorId,
        },
      });

      if (newDeadline) {
        await tx.tender.update({
          where: { id },
          data: { submissionDeadline: newDeadline },
        });
      }

      await tx.tenderTimelineEvent.create({
        data: {
          tenderId: id,
          eventType: 'AMENDED',
          reason: dto.summary,
          actorId,
        },
      });

      return amendment;
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_AMENDED',
      entityType: 'Tender',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: { summary: dto.summary, newDeadline: dto.newDeadline },
    });

    return result;
  }

  async extendDeadline(
    id: string,
    dto: ExtendTenderDeadlineDto,
    actorId: string,
  ) {
    const tender = await this.findOne(id);
    if (
      tender.status !== TenderStatus.PUBLISHED &&
      tender.status !== TenderStatus.OPEN
    ) {
      throw new BadRequestException(
        'Only PUBLISHED or OPEN tenders can have deadlines extended',
      );
    }

    const nextDeadline = new Date(dto.newDeadline);
    if (nextDeadline <= tender.submissionDeadline || nextDeadline <= new Date()) {
      throw new BadRequestException(
        'New deadline must be later than current deadline and in the future',
      );
    }

    const amendmentCount = await this.prisma.tenderAmendment.count({
      where: { tenderId: id },
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.tenderAmendment.create({
        data: {
          tenderId: id,
          amendmentNumber: amendmentCount + 1,
          summary: `Deadline extension: ${dto.reason}`,
          previousDeadline: tender.submissionDeadline,
          newDeadline: nextDeadline,
          createdById: actorId,
        },
      });

      return tx.tender.update({
        where: { id },
        data: {
          submissionDeadline: nextDeadline,
          timelineEvents: {
            create: {
              eventType: 'DEADLINE_EXTENDED',
              reason: dto.reason,
              actorId,
            },
          },
        },
      });
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_DEADLINE_EXTENDED',
      entityType: 'Tender',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: { reason: dto.reason, newDeadline: dto.newDeadline },
    });

    return updated;
  }

  async transitionWithReason(
    id: string,
    targetStatus: TenderStatus,
    dto: TenderActionReasonDto,
    actorId: string,
  ) {
    const tender = await this.findOne(id);
    this.assertTransition(tender.status, targetStatus);

    const updated = await this.prisma.tender.update({
      where: { id },
      data: {
        status: targetStatus,
        timelineEvents: {
          create: {
            eventType: `STATUS_${targetStatus}`,
            fromStatus: tender.status,
            toStatus: targetStatus,
            reason: dto.reason,
            actorId,
          },
        },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: `TENDER_${targetStatus}`,
      entityType: 'Tender',
      entityId: id,
      severity:
        targetStatus === TenderStatus.CANCELLED ||
        targetStatus === TenderStatus.SUSPENDED
          ? AuditSeverity.WARNING
          : AuditSeverity.INFO,
      metadata: { fromStatus: tender.status, reason: dto.reason },
    });

    return updated;
  }

  getTimeline(id: string) {
    return this.prisma.tenderTimelineEvent.findMany({
      where: { tenderId: id },
      orderBy: { createdAt: 'asc' },
      include: { actor: { select: { id: true, fullName: true } } },
    });
  }
}
