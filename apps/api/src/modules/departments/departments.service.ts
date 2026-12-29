import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AssignDepartmentMemberDto,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from './dto/departments.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findAll() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { memberships: true, tenders: true } } },
    });
  }

  async findOne(id: string) {
    const dept = await this.prisma.department.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    });
    if (!dept) throw new NotFoundException('Department not found');
    return dept;
  }

  async create(dto: CreateDepartmentDto, actorId: string) {
    const existing = await this.prisma.department.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) throw new ConflictException('Department code already exists');

    const dept = await this.prisma.department.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        description: dto.description,
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: dept.id,
      metadata: { code: dept.code, name: dept.name },
    });

    return dept;
  }

  async update(id: string, dto: UpdateDepartmentDto, actorId: string) {
    await this.findOne(id);
    const updated = await this.prisma.department.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'Department',
      entityId: id,
    });

    return updated;
  }

  async assignMember(departmentId: string, dto: AssignDepartmentMemberDto, actorId: string) {
    await this.findOne(departmentId);
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('User not found');

    const membership = await this.prisma.departmentMembership.upsert({
      where: {
        userId_departmentId: { userId: dto.userId, departmentId },
      },
      update: { isPrimary: dto.isPrimary ?? false },
      create: {
        userId: dto.userId,
        departmentId,
        isPrimary: dto.isPrimary ?? false,
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'DEPARTMENT_MEMBER_ASSIGNED',
      entityType: 'Department',
      entityId: departmentId,
      metadata: { userId: dto.userId, roleContext: RoleCode.DEPARTMENT_REP },
    });

    return membership;
  }
}
