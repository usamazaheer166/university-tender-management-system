import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleCode } from '@prisma/client';
import { PermissionsGuard } from './permissions.guard';
import { RolesGuard } from './roles.guard';

function createMockContext(user?: unknown): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RBAC Guards', () => {
  describe('RolesGuard', () => {
    it('allows access when user holds one of the required roles', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      const ctx = createMockContext({ roles: [RoleCode.PROCUREMENT_OFFICER] });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('denies access when user lacks required roles', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([RoleCode.SUPER_ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      const ctx = createMockContext({ roles: [RoleCode.VENDOR] });
      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });
  });

  describe('PermissionsGuard', () => {
    it('enforces explicit permission even for Super Admin', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['bids:read_confidential']),
      } as unknown as Reflector;
      const guard = new PermissionsGuard(reflector);

      const adminWithoutPerm = createMockContext({
        roles: [RoleCode.SUPER_ADMIN],
        permissions: ['users:manage'],
      });
      expect(() => guard.canActivate(adminWithoutPerm)).toThrow(ForbiddenException);

      const adminWithPerm = createMockContext({
        roles: [RoleCode.SUPER_ADMIN],
        permissions: ['users:manage', 'bids:read_confidential'],
      });
      expect(guard.canActivate(adminWithPerm)).toBe(true);
    });
  });
});
