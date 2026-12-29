import { RoleCode } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  fullName: string;
  roles: RoleCode[];
  permissions: string[];
  departmentIds: string[];
  vendorId: string | null;
}
