import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { RoleCode, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const prismaMock = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    vendor: {
      findFirst: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const jwtMock = {
    signAsync: jest.fn().mockResolvedValue('mock-access-token'),
  };

  const configMock = {
    get: jest.fn().mockReturnValue('7d'),
  };

  const auditMock = {
    record: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
        { provide: ConfigService, useValue: configMock },
        { provide: AuditLogsService, useValue: auditMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('throws ConflictException when registering duplicate email/username', async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.registerVendor({
        email: 'dup@example.com',
        username: 'dup_user',
        password: 'Password123!',
        fullName: 'Test User',
        companyName: 'Test Co',
        registrationNumber: 'REG-1',
        taxId: 'TAX-1',
        address: '123 St',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in an active user with valid credentials and records audit log', async () => {
    const passwordHash = await bcrypt.hash('DemoPass123!', 4);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'admin@demo.university.edu',
      username: 'demo_admin',
      fullName: 'Demo Admin',
      passwordHash,
      status: UserStatus.ACTIVE,
      userRoles: [{ role: { code: RoleCode.SUPER_ADMIN } }],
    });
    prismaMock.$transaction.mockResolvedValue([{}, {}]);

    const result = await service.login({
      identifier: 'admin@demo.university.edu',
      password: 'DemoPass123!',
    });

    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBeDefined();
    expect(result.user.roles).toEqual([RoleCode.SUPER_ADMIN]);
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOGIN_SUCCESS', actorId: 'user-1' }),
    );
  });

  it('rejects invalid credentials and records LOGIN_FAILED audit event', async () => {
    const passwordHash = await bcrypt.hash('CorrectPass123!', 4);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'admin@demo.university.edu',
      passwordHash,
      status: UserStatus.ACTIVE,
      userRoles: [],
    });

    await expect(
      service.login({
        identifier: 'admin@demo.university.edu',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOGIN_FAILED' }),
    );
  });

  it('rejects suspended user login', async () => {
    const passwordHash = await bcrypt.hash('DemoPass123!', 4);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-2',
      email: 'suspended@example.com',
      passwordHash,
      status: UserStatus.SUSPENDED,
      userRoles: [],
    });

    await expect(
      service.login({
        identifier: 'suspended@example.com',
        password: 'DemoPass123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('revokes all user sessions when refresh token reuse is detected', async () => {
    prismaMock.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 10000),
      user: { id: 'user-1', status: UserStatus.ACTIVE },
    });

    await expect(
      service.refresh({ refreshToken: 'reused-raw-token' }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'REFRESH_TOKEN_REUSE_DETECTED' }),
    );
  });
});
