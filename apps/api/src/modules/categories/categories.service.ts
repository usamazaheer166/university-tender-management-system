import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findAll() {
    return this.prisma.tenderCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async create(
    dto: { code: string; name: string; description?: string },
    actorId: string,
  ) {
    const existing = await this.prisma.tenderCategory.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) throw new ConflictException('Category code already exists');

    const category = await this.prisma.tenderCategory.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        description: dto.description,
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_CATEGORY_CREATED',
      entityType: 'TenderCategory',
      entityId: category.id,
    });

    return category;
  }

  async update(
    id: string,
    dto: { name?: string; description?: string; isActive?: boolean },
    actorId: string,
  ) {
    const existing = await this.prisma.tenderCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tender category not found');

    const updated = await this.prisma.tenderCategory.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'TENDER_CATEGORY_UPDATED',
      entityType: 'TenderCategory',
      entityId: id,
    });

    return updated;
  }
}
