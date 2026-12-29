import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditSeverity,
  Prisma,
  ProcurementRequestStatus,
  RoleCode,
  TenderStatus,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AddRequestCommentDto,
  ConvertToTenderDto,
  CreateProcurementRequestDto,
  DecisionReasonDto,
  UpdateProcurementRequestDto,
} from './dto/procurement-requests.dto';

const ALLOWED_REQUEST_TRANSITIONS: Record<
  ProcurementRequestStatus,
  ProcurementRequestStatus[]
> = {
  [ProcurementRequestStatus.DRAFT]: [ProcurementRequestStatus.SUBMITTED],
  [ProcurementRequestStatus.SUBMITTED]: [ProcurementRequestStatus.UNDER_REVIEW],
  [ProcurementRequestStatus.UNDER_REVIEW]: [
    ProcurementRequestStatus.CHANGES_REQUESTED,
    ProcurementRequestStatus.APPROVED,
    ProcurementRequestStatus.REJECTED,
  ],
  [ProcurementRequestStatus.CHANGES_REQUESTED]: [
    ProcurementRequestStatus.RESUBMITTED,
  ],
  [ProcurementRequestStatus.RESUBMITTED]: [
    ProcurementRequestStatus.UNDER_REVIEW,
  ],
  [ProcurementRequestStatus.APPROVED]: [
    ProcurementRequestStatus.CONVERTED_TO_TENDER,
  ],
  [ProcurementRequestStatus.REJECTED]: [],
  [ProcurementRequestStatus.CONVERTED_TO_TENDER]: [],
};

@Injectable()
export class ProcurementRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private assertTransition(
    from: ProcurementRequestStatus,
    to: ProcurementRequestStatus,
  ): void {
    const allowed = ALLOWED_REQUEST_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Invalid procurement request transition from ${from} to ${to}`,
      );
    }
  }

  private assertDepartmentAccess(
    user: AuthenticatedUser,
    departmentId: string,
  ): void {
    const isPrivileged = user.roles.some((r) =>
      (
        [
          RoleCode.PROCUREMENT_OFFICER,
          RoleCode.APPROVER,
          RoleCode.SUPER_ADMIN,
        ] as RoleCode[]
      ).includes(r),
    );
    if (!isPrivileged && !user.departmentIds.includes(departmentId)) {
      throw new ForbiddenException(
        'You can only access procurement requests for your own department',
      );
    }
  }

  async findAll(
    user: AuthenticatedUser,
    params: {
      page: number;
      pageSize: number;
      status?: ProcurementRequestStatus;
      departmentId?: string;
    },
  ) {
    const isPrivileged = user.roles.some((r) =>
      (
        [
          RoleCode.PROCUREMENT_OFFICER,
          RoleCode.APPROVER,
          RoleCode.SUPER_ADMIN,
        ] as RoleCode[]
      ).includes(r),
    );

    const where: Prisma.ProcurementRequestWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.departmentId ? { departmentId: params.departmentId } : {}),
      ...(!isPrivileged ? { departmentId: { in: user.departmentIds } } : {}),
    };

    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.procurementRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          department: { select: { id: true, code: true, name: true } },
          requestedBy: { select: { id: true, fullName: true, email: true } },
        },
      }),
      this.prisma.procurementRequest.count({ where }),
    ]);

    return {
      data: items,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / params.pageSize),
      },
    };
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const req = await this.prisma.procurementRequest.findUnique({
      where: { id },
      include: {
        department: true,
        requestedBy: { select: { id: true, fullName: true, email: true } },
        items: true,
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, fullName: true } } },
        },
        attachments: { include: { fileObject: true } },
        tender: { select: { id: true, referenceNumber: true, status: true } },
      },
    });
    if (!req) throw new NotFoundException('Procurement request not found');
    this.assertDepartmentAccess(user, req.departmentId);
    return req;
  }

  async create(dto: CreateProcurementRequestDto, user: AuthenticatedUser) {
    this.assertDepartmentAccess(user, dto.departmentId);

    const year = new Date().getUTCFullYear();
    const count = await this.prisma.procurementRequest.count();
    const referenceNumber = `PR/${year}/${String(count + 1).padStart(4, '0')}`;

    const created = await this.prisma.procurementRequest.create({
      data: {
        referenceNumber,
        departmentId: dto.departmentId,
        requestedById: user.id,
        title: dto.title,
        justification: dto.justification,
        description: dto.description,
        estimatedBudget: dto.estimatedBudget,
        requiredByDate: new Date(dto.requiredByDate),
        status: ProcurementRequestStatus.DRAFT,
        items: {
          create: dto.items.map((item) => ({
            name: item.name,
            specifications: item.specifications,
            quantity: item.quantity,
            unit: item.unit,
            estimatedUnitCost: item.estimatedUnitCost,
          })),
        },
      },
      include: { items: true },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_CREATED',
      entityType: 'ProcurementRequest',
      entityId: created.id,
      metadata: { referenceNumber },
    });

    return created;
  }

  async update(
    id: string,
    dto: UpdateProcurementRequestDto,
    user: AuthenticatedUser,
  ) {
    const existing = await this.findOne(id, user);
    if (
      existing.status !== ProcurementRequestStatus.DRAFT &&
      existing.status !== ProcurementRequestStatus.CHANGES_REQUESTED
    ) {
      throw new BadRequestException(
        `Cannot edit request in ${existing.status} status`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.items) {
        await tx.procurementRequestItem.deleteMany({ where: { requestId: id } });
      }
      return tx.procurementRequest.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.justification !== undefined
            ? { justification: dto.justification }
            : {}),
          ...(dto.description !== undefined
            ? { description: dto.description }
            : {}),
          ...(dto.estimatedBudget !== undefined
            ? { estimatedBudget: dto.estimatedBudget }
            : {}),
          ...(dto.requiredByDate !== undefined
            ? { requiredByDate: new Date(dto.requiredByDate) }
            : {}),
          ...(dto.items
            ? {
                items: {
                  create: dto.items.map((item) => ({
                    name: item.name,
                    specifications: item.specifications,
                    quantity: item.quantity,
                    unit: item.unit,
                    estimatedUnitCost: item.estimatedUnitCost,
                  })),
                },
              }
            : {}),
        },
        include: { items: true },
      });
    });

    return updated;
  }

  async submit(id: string, user: AuthenticatedUser) {
    const req = await this.findOne(id, user);
    const targetStatus =
      req.status === ProcurementRequestStatus.CHANGES_REQUESTED
        ? ProcurementRequestStatus.RESUBMITTED
        : ProcurementRequestStatus.SUBMITTED;

    this.assertTransition(req.status, targetStatus);

    const updated = await this.prisma.procurementRequest.update({
      where: { id },
      data: { status: targetStatus },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: `PROCUREMENT_REQUEST_${targetStatus}`,
      entityType: 'ProcurementRequest',
      entityId: id,
    });

    return updated;
  }

  async startReview(id: string, user: AuthenticatedUser) {
    const req = await this.findOne(id, user);
    this.assertTransition(req.status, ProcurementRequestStatus.UNDER_REVIEW);

    const updated = await this.prisma.procurementRequest.update({
      where: { id },
      data: { status: ProcurementRequestStatus.UNDER_REVIEW },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_UNDER_REVIEW',
      entityType: 'ProcurementRequest',
      entityId: id,
    });

    return updated;
  }

  async requestChanges(
    id: string,
    dto: DecisionReasonDto,
    user: AuthenticatedUser,
  ) {
    const req = await this.findOne(id, user);
    this.assertTransition(req.status, ProcurementRequestStatus.CHANGES_REQUESTED);

    const [updated] = await this.prisma.$transaction([
      this.prisma.procurementRequest.update({
        where: { id },
        data: { status: ProcurementRequestStatus.CHANGES_REQUESTED },
      }),
      this.prisma.procurementRequestComment.create({
        data: {
          requestId: id,
          authorId: user.id,
          comment: `[CHANGES REQUESTED] ${dto.reason}`,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_CHANGES_REQUESTED',
      entityType: 'ProcurementRequest',
      entityId: id,
      metadata: { reason: dto.reason },
    });

    return updated;
  }

  async approve(id: string, user: AuthenticatedUser) {
    const req = await this.findOne(id, user);
    this.assertTransition(req.status, ProcurementRequestStatus.APPROVED);

    const updated = await this.prisma.procurementRequest.update({
      where: { id },
      data: { status: ProcurementRequestStatus.APPROVED },
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_APPROVED',
      entityType: 'ProcurementRequest',
      entityId: id,
    });

    return updated;
  }

  async reject(id: string, dto: DecisionReasonDto, user: AuthenticatedUser) {
    const req = await this.findOne(id, user);
    this.assertTransition(req.status, ProcurementRequestStatus.REJECTED);

    const [updated] = await this.prisma.$transaction([
      this.prisma.procurementRequest.update({
        where: { id },
        data: { status: ProcurementRequestStatus.REJECTED },
      }),
      this.prisma.procurementRequestComment.create({
        data: {
          requestId: id,
          authorId: user.id,
          comment: `[REJECTED] ${dto.reason}`,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_REJECTED',
      entityType: 'ProcurementRequest',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: { reason: dto.reason },
    });

    return updated;
  }

  async addComment(
    id: string,
    dto: AddRequestCommentDto,
    user: AuthenticatedUser,
  ) {
    await this.findOne(id, user);
    return this.prisma.procurementRequestComment.create({
      data: {
        requestId: id,
        authorId: user.id,
        comment: dto.comment,
      },
    });
  }

  async convertToTender(
    id: string,
    dto: ConvertToTenderDto,
    user: AuthenticatedUser,
  ) {
    const req = await this.findOne(id, user);
    this.assertTransition(
      req.status,
      ProcurementRequestStatus.CONVERTED_TO_TENDER,
    );

    const year = new Date().getUTCFullYear();
    const tenderCount = await this.prisma.tender.count();
    const referenceNumber = `UNI/PROC/${year}/${String(tenderCount + 1).padStart(4, '0')}`;

    const tender = await this.prisma.$transaction(async (tx) => {
      await tx.procurementRequest.update({
        where: { id },
        data: { status: ProcurementRequestStatus.CONVERTED_TO_TENDER },
      });

      return tx.tender.create({
        data: {
          referenceNumber,
          procurementRequestId: req.id,
          departmentId: req.departmentId,
          categoryId: dto.categoryId,
          createdById: user.id,
          title: req.title,
          description: req.description,
          procurementType: dto.procurementType,
          estimatedBudget: req.estimatedBudget,
          submissionDeadline: new Date(dto.submissionDeadline),
          status: TenderStatus.DRAFT,
          items: {
            create: req.items.map((item) => ({
              name: item.name,
              specifications: item.specifications,
              quantity: item.quantity,
              unit: item.unit,
            })),
          },
          timelineEvents: {
            create: {
              eventType: 'CREATED_FROM_REQUEST',
              toStatus: TenderStatus.DRAFT,
              actorId: user.id,
              reason: `Converted from ${req.referenceNumber}`,
            },
          },
        },
        include: { items: true },
      });
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'PROCUREMENT_REQUEST_CONVERTED_TO_TENDER',
      entityType: 'ProcurementRequest',
      entityId: id,
      metadata: { tenderId: tender.id, referenceNumber },
    });

    return tender;
  }
}
