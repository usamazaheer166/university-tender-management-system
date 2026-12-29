import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuditSeverity, RoleCode, UserStatus, VendorStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterVendorDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyEmailDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private generateRandomToken(): { raw: string; hash: string } {
    const raw = randomBytes(32).toString('hex');
    return { raw, hash: this.hashToken(raw) };
  }

  private getRefreshExpiryDate(): Date {
    const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';
    const days = expiresIn.endsWith('d') ? parseInt(expiresIn, 10) || 7 : 7;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  async registerVendor(dto: RegisterVendorDto, ipAddress?: string) {
    const existingUser = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email.toLowerCase() }, { username: dto.username }] },
    });
    if (existingUser) {
      throw new ConflictException('Email or username is already registered');
    }

    const existingVendor = await this.prisma.vendor.findFirst({
      where: {
        OR: [
          { registrationNumber: dto.registrationNumber },
          { taxId: dto.taxId },
        ],
      },
    });
    if (existingVendor) {
      throw new ConflictException('A vendor with this registration number or tax ID already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const verificationToken = this.generateRandomToken();

    const result = await this.prisma.$transaction(async (tx) => {
      const vendorRole = await tx.role.findUnique({
        where: { code: RoleCode.VENDOR },
      });
      if (!vendorRole) {
        throw new BadRequestException('System VENDOR role is not initialized');
      }

      const user = await tx.user.create({
        data: {
          email: dto.email.toLowerCase(),
          username: dto.username,
          passwordHash,
          fullName: dto.fullName,
          phone: dto.phone,
          status: UserStatus.PENDING_VERIFICATION,
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, roleId: vendorRole.id },
      });

      const vendor = await tx.vendor.create({
        data: {
          userId: user.id,
          companyName: dto.companyName,
          registrationNumber: dto.registrationNumber,
          taxId: dto.taxId,
          address: dto.address,
          contactName: dto.fullName,
          contactEmail: dto.email.toLowerCase(),
          contactPhone: dto.phone ?? '',
          status: VendorStatus.PENDING_VERIFICATION,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: verificationToken.hash,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      await tx.emailOutbox.create({
        data: {
          toEmail: user.email,
          subject: 'Verify your University Tender Portal account',
          template: 'vendor-email-verification',
          payload: {
            fullName: user.fullName,
            companyName: vendor.companyName,
            verificationToken: verificationToken.raw,
          },
        },
      });

      return { user, vendor };
    });

    await this.auditLogs.record({
      actorId: result.user.id,
      action: 'VENDOR_REGISTERED',
      entityType: 'Vendor',
      entityId: result.vendor.id,
      ipAddress,
      metadata: { email: result.user.email, companyName: result.vendor.companyName },
    });

    return {
      userId: result.user.id,
      vendorId: result.vendor.id,
      status: result.user.status,
      message: 'Registration received. Please verify your email address.',
    };
  }

  async verifyEmail(dto: VerifyEmailDto, ipAddress?: string) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('Verification token is invalid or expired');
    }

    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: record.userId },
        data: {
          emailVerifiedAt: new Date(),
          status:
            record.user.status === UserStatus.PENDING_VERIFICATION
              ? UserStatus.ACTIVE
              : record.user.status,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId: record.userId,
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: record.userId,
      ipAddress,
    });

    return { verified: true };
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const identifier = dto.identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { username: identifier }],
        deletedAt: null,
      },
      include: {
        userRoles: { include: { role: true } },
      },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      await this.auditLogs.record({
        actorId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user?.id ?? identifier,
        severity: AuditSeverity.WARNING,
        ipAddress,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException(`Account is ${user.status}`);
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });

    const refresh = this.generateRandomToken();
    await this.prisma.$transaction([
      this.prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: refresh.hash,
          userAgent,
          ipAddress,
          expiresAt: this.getRefreshExpiryDate(),
        },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
    ]);

    await this.auditLogs.record({
      actorId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    return {
      accessToken,
      refreshToken: refresh.raw,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        roles: user.userRoles.map((ur) => ur.role.code),
      },
    };
  }

  async refresh(dto: RefreshTokenDto, ipAddress?: string, userAgent?: string) {
    const tokenHash = this.hashToken(dto.refreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (existing.revokedAt) {
      // Token reuse detected: revoke all active sessions for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditLogs.record({
        actorId: existing.userId,
        action: 'REFRESH_TOKEN_REUSE_DETECTED',
        entityType: 'User',
        entityId: existing.userId,
        severity: AuditSeverity.CRITICAL,
        ipAddress,
      });
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (existing.expiresAt < new Date() || existing.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Refresh token expired or account inactive');
    }

    const nextRefresh = this.generateRandomToken();
    const accessToken = await this.jwtService.signAsync({
      sub: existing.user.id,
      email: existing.user.email,
    });

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: nextRefresh.hash,
          userAgent,
          ipAddress,
          expiresAt: this.getRefreshExpiryDate(),
        },
      }),
    ]);

    return {
      accessToken,
      refreshToken: nextRefresh.raw,
    };
  }

  async logout(dto: RefreshTokenDto, userId: string, ipAddress?: string) {
    const tokenHash = this.hashToken(dto.refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.auditLogs.record({
      actorId: userId,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: userId,
      ipAddress,
    });

    return { loggedOut: true };
  }

  async forgotPassword(dto: ForgotPasswordDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (user && !user.deletedAt) {
      const resetToken = this.generateRandomToken();
      await this.prisma.$transaction([
        this.prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: resetToken.hash,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        }),
        this.prisma.emailOutbox.create({
          data: {
            toEmail: user.email,
            subject: 'Password reset request',
            template: 'password-reset',
            payload: { fullName: user.fullName, resetToken: resetToken.raw },
          },
        }),
      ]);

      await this.auditLogs.record({
        actorId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
      });
    }

    return {
      message: 'If an account with that email exists, a reset link has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, ipAddress?: string) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('Reset token is invalid or expired');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.auditLogs.record({
      actorId: record.userId,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: record.userId,
      severity: AuditSeverity.WARNING,
      ipAddress,
    });

    return { reset: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.auditLogs.record({
      actorId: userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: userId,
      severity: AuditSeverity.WARNING,
      ipAddress,
    });

    return { changed: true };
  }

  async getMe(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        userRoles: {
          include: {
            role: { select: { id: true, code: true, name: true } },
          },
        },
        departmentMemberships: {
          include: {
            department: { select: { id: true, code: true, name: true } },
          },
        },
        vendor: {
          select: { id: true, companyName: true, status: true },
        },
      },
    });
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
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
      },
    });
  }
}
