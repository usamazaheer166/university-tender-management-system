import { Injectable } from '@nestjs/common';
import { AuditSeverity, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export interface RecordAuditInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  severity?: AuditSeverity;
  ipAddress?: string;
  metadata?: Prisma.InputJsonValue;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordAuditInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        severity: input.severity ?? AuditSeverity.INFO,
        ipAddress: input.ipAddress ?? null,
        metadata: input.metadata ?? undefined,
      },
    });
  }

  async findAll(params: {
    page: number;
    pageSize: number;
    actorId?: string;
    entityType?: string;
    action?: string;
    severity?: AuditSeverity;
  }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(params.actorId ? { actorId: params.actorId } : {}),
      ...(params.entityType ? { entityType: params.entityType } : {}),
      ...(params.action ? { action: { contains: params.action, mode: 'insensitive' } } : {}),
      ...(params.severity ? { severity: params.severity } : {}),
    };

    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          actor: { select: { id: true, email: true, fullName: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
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
}
