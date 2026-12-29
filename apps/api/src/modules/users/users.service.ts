import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditSeverity, Prisma, RoleCode, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AssignUserRolesDto,
  CreateStaffUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async findAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    status?: UserStatus;
    role?: RoleCode;
  }) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.role
        ? { userRoles: { some: { role: { code: params.role } } } }
        : {}),
      ...(params.search
        ? {
            OR: [
              { email: { contains: params.search, mode: 'insensitive' } },
              { username: { contains: params.search, mode: 'insensitive' } },
              { fullName: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, totalItems] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          email: true,
          username: true,
          fullName: true,
          phone: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          userRoles: {
            include: { role: { select: { id: true, code: true, name: true } } },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / params.pageSize),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        userRoles: {
          include: { role: { select: { id: true, code: true, name: true } } },
        },
        departmentMemberships: {
          include: { department: { select: { id: true, code: true, name: true } } },
        },
        vendor: { select: { id: true, companyName: true, status: true } },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async createStaff(dto: CreateStaffUserDto, actorId: string) {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email.toLowerCase() }, { username: dto.username }] },
    });
    if (existing) {
      throw new ConflictException('Email or username already exists');
    }

    const roles = await this.prisma.role.findMany({
      where: { code: { in: dto.roles } },
    });
    if (roles.length !== dto.roles.length) {
      throw new BadRequestException('One or more specified roles do not exist');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: dto.email.toLowerCase(),
          username: dto.username,
          passwordHash,
          fullName: dto.fullName,
          phone: dto.phone,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: new Date(),
        },
      });

      await tx.userRole.createMany({
        data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
      });

      return user;
    });

    await this.auditLogs.record({
      actorId,
      action: 'STAFF_USER_CREATED',
      entityType: 'User',
      entityId: created.id,
      metadata: { email: created.email, roles: dto.roles },
    });

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    await this.findOne(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        phone: true,
        status: true,
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: id,
    });

    return updated;
  }

  async updateStatus(id: string, dto: UpdateUserStatusDto, actorId: string) {
    const user = await this.findOne(id);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { status: dto.status },
      }),
      ...(dto.status !== UserStatus.ACTIVE
        ? [
            this.prisma.refreshToken.updateMany({
              where: { userId: id, revokedAt: null },
              data: { revokedAt: new Date() },
            }),
          ]
        : []),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'USER_STATUS_CHANGED',
      entityType: 'User',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: {
        fromStatus: user.status,
        toStatus: dto.status,
        reason: dto.reason,
      },
    });

    return this.findOne(id);
  }

  async assignRoles(id: string, dto: AssignUserRolesDto, actorId: string) {
    await this.findOne(id);
    const roles = await this.prisma.role.findMany({
      where: { code: { in: dto.roles } },
    });
    if (roles.length !== dto.roles.length) {
      throw new BadRequestException('One or more specified roles do not exist');
    }

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: id } }),
      this.prisma.userRole.createMany({
        data: roles.map((r) => ({ userId: id, roleId: r.id })),
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'USER_ROLES_UPDATED',
      entityType: 'User',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: { roles: dto.roles },
    });

    return this.findOne(id);
  }
}
