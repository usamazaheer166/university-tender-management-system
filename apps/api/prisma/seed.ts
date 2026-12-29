import { PrismaClient, RoleCode, UserStatus, VendorStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SYSTEM_ROLES: Array<{ code: RoleCode; name: string; description: string }> = [
  { code: RoleCode.PUBLIC_VISITOR, name: 'Public Visitor', description: 'Unauthenticated public tender portal access' },
  { code: RoleCode.VENDOR, name: 'Vendor / Supplier', description: 'External supplier submitting bids' },
  { code: RoleCode.DEPARTMENT_REP, name: 'Department Representative', description: 'University department procurement requester' },
  { code: RoleCode.PROCUREMENT_OFFICER, name: 'Procurement Officer', description: 'Administers tenders, vendors, and procurement requests' },
  { code: RoleCode.EVALUATION_MEMBER, name: 'Evaluation Committee Member', description: 'Scores assigned bids and submits recommendations' },
  { code: RoleCode.APPROVER, name: 'Approver / Procurement Head', description: 'Approves or rejects evaluation recommendations and awards' },
  { code: RoleCode.SUPER_ADMIN, name: 'Super Admin', description: 'System administration; sensitive bid access is explicitly audited' },
];

const SYSTEM_PERMISSIONS: Array<{ code: string; module: string; description: string }> = [
  { code: 'users:read', module: 'users', description: 'View users' },
  { code: 'users:manage', module: 'users', description: 'Create, update, activate/suspend users' },
  { code: 'roles:manage', module: 'roles', description: 'Manage roles and permissions' },
  { code: 'departments:manage', module: 'departments', description: 'Manage university departments' },
  { code: 'categories:manage', module: 'categories', description: 'Manage tender categories' },
  { code: 'requests:create', module: 'procurement_requests', description: 'Create procurement requests' },
  { code: 'requests:review', module: 'procurement_requests', description: 'Review, approve, or reject procurement requests' },
  { code: 'tenders:manage', module: 'tenders', description: 'Create, edit, publish, amend, extend, cancel tenders' },
  { code: 'vendors:verify', module: 'vendors', description: 'Verify, reject, or suspend vendors' },
  { code: 'bids:submit', module: 'bids', description: 'Create and submit vendor bids' },
  { code: 'bids:read_confidential', module: 'bids', description: 'Explicit audited permission to access confidential bid contents' },
  { code: 'opening:manage', module: 'opening', description: 'Schedule and record bid opening events' },
  { code: 'evaluation:score', module: 'evaluation', description: 'Score assigned tenders as committee member' },
  { code: 'approvals:decide', module: 'approvals', description: 'Approve, reject, or send back award recommendations' },
  { code: 'awards:issue', module: 'awards', description: 'Issue and publish tender awards' },
  { code: 'contracts:manage', module: 'contracts', description: 'Create and manage contracts and milestones' },
  { code: 'audit:read', module: 'audit', description: 'View append-only audit logs' },
  { code: 'reports:export', module: 'reports', description: 'Export authorized reports' },
  { code: 'settings:manage', module: 'settings', description: 'Manage system settings' },
];

async function main(): Promise<void> {
  for (const role of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description },
      create: role,
    });
  }

  for (const perm of SYSTEM_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  const demoDept = await prisma.department.upsert({
    where: { code: 'ENG-CS' },
    update: {},
    create: {
      code: 'ENG-CS',
      name: 'Department of Computer Science & Engineering',
      description: 'Demo university academic department',
    },
  });

  await prisma.tenderCategory.upsert({
    where: { code: 'IT-EQUIP' },
    update: {},
    create: {
      code: 'IT-EQUIP',
      name: 'IT & Laboratory Equipment',
      description: 'Computers, servers, networking, and lab hardware',
    },
  });

  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@demo.university.edu' },
    update: {},
    create: {
      email: 'admin@demo.university.edu',
      username: 'demo_admin',
      passwordHash,
      fullName: 'Demo Super Admin',
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.SUPER_ADMIN } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
    update: {},
    create: { userId: adminUser.id, roleId: adminRole.id },
  });

  const deptUser = await prisma.user.upsert({
    where: { email: 'dept.rep@demo.university.edu' },
    update: {},
    create: {
      email: 'dept.rep@demo.university.edu',
      username: 'demo_dept_rep',
      passwordHash,
      fullName: 'Demo Department Representative',
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });
  const deptRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.DEPARTMENT_REP } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: deptUser.id, roleId: deptRole.id } },
    update: {},
    create: { userId: deptUser.id, roleId: deptRole.id },
  });
  await prisma.departmentMembership.upsert({
    where: { userId_departmentId: { userId: deptUser.id, departmentId: demoDept.id } },
    update: {},
    create: { userId: deptUser.id, departmentId: demoDept.id, isPrimary: true },
  });

  const vendorUser = await prisma.user.upsert({
    where: { email: 'vendor@demo-supplier.example.com' },
    update: {},
    create: {
      email: 'vendor@demo-supplier.example.com',
      username: 'demo_vendor',
      passwordHash,
      fullName: 'Demo Vendor Contact',
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });
  const vendorRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.VENDOR } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: vendorUser.id, roleId: vendorRole.id } },
    update: {},
    create: { userId: vendorUser.id, roleId: vendorRole.id },
  });
  await prisma.vendor.upsert({
    where: { userId: vendorUser.id },
    update: {},
    create: {
      userId: vendorUser.id,
      companyName: 'Demo Lab Supplies Ltd.',
      registrationNumber: 'REG-DEMO-0001',
      taxId: 'TAX-DEMO-0001',
      address: '100 Demo Innovation Park',
      contactName: 'Demo Vendor Contact',
      contactEmail: 'vendor@demo-supplier.example.com',
      contactPhone: '+1-555-0100',
      status: VendorStatus.VERIFIED,
    },
  });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
