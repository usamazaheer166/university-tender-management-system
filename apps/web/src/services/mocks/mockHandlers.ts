import type {
  AuthSession,
  UserProfile,
  RoleDefinition,
  Department,
  TenderCategory,
  SystemSettings,
  ProcurementRequest,
  Tender,
  VendorProfile,
  Bid,
  BidSubmissionReceipt,
  OpeningEvent,
  ConflictDeclaration,
  BidEvaluationRecord,
  EvaluationRecommendation,
  PublicAwardNotice,
  Contract,
  ContractMilestone,
  DocumentItem,
  NotificationPreference,
  AuditLogEntry,
  DashboardStats,
  ListQueryParams,
  PaginatedResponse,
  ReportSummaryRow,
} from '@utms/shared-types';
import { ApiClientError } from '@/services/api/client';
import {
  SEED_USERS,
  SEED_ROLES,
  SEED_DEPARTMENTS,
  SEED_CATEGORIES,
  SEED_VENDORS,
  SEED_REQUESTS,
  SEED_TENDERS,
  SEED_BIDS,
  SEED_OPENING_EVENTS,
  SEED_CONFLICTS,
  SEED_EVALUATIONS,
  SEED_APPROVALS,
  SEED_PUBLIC_AWARDS,
  SEED_CONTRACTS,
  SEED_NOTIFICATIONS,
  SEED_NOTIFICATION_PREFS,
  SEED_AUDIT_LOGS,
  SEED_SETTINGS,
} from './seedData';

const delay = (ms = 140) => new Promise((res) => setTimeout(res, ms));

const MOCK_USER_STORAGE_KEY = 'utms_mock_current_user_id';

// In-memory stateful dev store (never used in production when VITE_USE_MOCK_API=false)
const db = {
  users: structuredClone(SEED_USERS),
  roles: structuredClone(SEED_ROLES),
  departments: structuredClone(SEED_DEPARTMENTS),
  categories: structuredClone(SEED_CATEGORIES),
  vendors: structuredClone(SEED_VENDORS),
  requests: structuredClone(SEED_REQUESTS),
  tenders: structuredClone(SEED_TENDERS),
  bids: structuredClone(SEED_BIDS),
  openingEvents: structuredClone(SEED_OPENING_EVENTS),
  conflicts: structuredClone(SEED_CONFLICTS),
  evaluations: structuredClone(SEED_EVALUATIONS),
  approvals: structuredClone(SEED_APPROVALS),
  publicAwards: structuredClone(SEED_PUBLIC_AWARDS),
  contracts: structuredClone(SEED_CONTRACTS),
  notifications: structuredClone(SEED_NOTIFICATIONS),
  notificationPrefs: structuredClone(SEED_NOTIFICATION_PREFS),
  auditLogs: structuredClone(SEED_AUDIT_LOGS),
  settings: structuredClone(SEED_SETTINGS),
};

function currentMockUser(): UserProfile | null {
  try {
    const id = localStorage.getItem(MOCK_USER_STORAGE_KEY);
    if (!id) return null;
    return db.users.find((u) => u.id === id) || null;
  } catch {
    return null;
  }
}

function appendAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) {
  db.auditLogs.unshift({
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
  });
}

function paginate<T>(items: T[], params?: ListQueryParams): PaginatedResponse<T> {
  const page = Math.max(1, Number(params?.page || 1));
  const pageSize = Math.max(1, Number(params?.pageSize || 12));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize;
  return {
    data: structuredClone(items.slice(start, start + pageSize)),
    pagination: { page, pageSize, totalItems, totalPages },
    meta: { requestId: `mock-${Date.now()}` },
  };
}

export const mockAuthApi = {
  async login(payload: { identifier: string; password: string }): Promise<AuthSession> {
    await delay(200);
    const idLower = payload.identifier.trim().toLowerCase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === idLower || u.username.toLowerCase() === idLower,
    );
    if (!user || payload.password.length < 8) {
      throw new ApiClientError({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email/username or password. Please verify your credentials.',
        statusCode: 401,
      });
    }
    if (user.status === 'PENDING_APPROVAL') {
      throw new ApiClientError({
        code: 'ACCOUNT_PENDING_APPROVAL',
        message: 'Your vendor registration is currently pending Procurement Office approval.',
        statusCode: 403,
      });
    }
    if (user.status === 'SUSPENDED') {
      throw new ApiClientError({
        code: 'ACCOUNT_SUSPENDED',
        message: 'This account has been suspended. Contact the University Procurement Office.',
        statusCode: 403,
      });
    }
    user.lastLoginAt = new Date().toISOString();
    try {
      localStorage.setItem(MOCK_USER_STORAGE_KEY, user.id);
    } catch {
      // ignore
    }
    appendAudit({
      actorId: user.id,
      actorName: `${user.firstName} ${user.lastName}`,
      actorRole: user.roles[0],
      action: 'AUTH_LOGIN',
      entityType: 'Session',
      entityId: user.id,
      severity: 'INFO',
      summary: `Authenticated session initiated for ${user.email}.`,
    });
    return {
      user: structuredClone(user),
      tokens: {
        accessToken: `mock-jwt-${user.id}-${Date.now()}`,
        refreshToken: `mock-refresh-${user.id}`,
        expiresAt: new Date(Date.now() + 8 * 3600000).toISOString(),
      },
    };
  },

  async registerVendor(payload: Record<string, unknown>) {
    await delay(260);
    const email = String(payload.email || '').toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new ApiClientError({
        code: 'DUPLICATE_EMAIL',
        message: 'An account with this business email already exists.',
        statusCode: 409,
      });
    }
    const userId = `usr-vnd-${Date.now()}`;
    const vendorId = `vnd-${Date.now()}`;
    const newUser: UserProfile = {
      id: userId,
      email,
      username: email.split('@')[0],
      firstName: String(payload.firstName || 'Vendor'),
      lastName: String(payload.lastName || 'User'),
      phone: String(payload.phone || ''),
      roles: ['VENDOR'],
      permissions: db.roles.find((r) => r.code === 'VENDOR')?.permissions || [],
      status: 'PENDING_APPROVAL',
      emailVerified: false,
      vendorId,
      vendorName: String(payload.legalName || 'New Vendor'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.unshift(newUser);
    db.vendors.unshift({
      id: vendorId,
      userId,
      legalName: String(payload.legalName || 'New Vendor'),
      registrationNumber: String(payload.registrationNumber || ''),
      taxId: String(payload.taxId || ''),
      addressLine1: 'Pending company address update',
      city: 'Pending',
      country: 'United States',
      primaryContactName: `${newUser.firstName} ${newUser.lastName}`,
      primaryContactEmail: email,
      primaryContactPhone: newUser.phone || '',
      businessCategories: [],
      verificationStatus: 'PENDING_VERIFICATION',
      documents: [],
      activeBidsCount: 0,
      awardedContractsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    appendAudit({
      actorId: userId,
      actorName: `${newUser.firstName} ${newUser.lastName}`,
      actorRole: 'VENDOR',
      action: 'VENDOR_REGISTERED',
      entityType: 'Vendor',
      entityId: vendorId,
      entityRef: String(payload.registrationNumber || ''),
      severity: 'INFO',
      summary: `Vendor self-registration submitted for ${payload.legalName}.`,
    });
    return {
      userId,
      status: 'PENDING_EMAIL_VERIFICATION',
      message: 'Registration received. Please verify your email address while Procurement reviews your application.',
    };
  },

  async logout() {
    await delay(80);
    try {
      localStorage.removeItem(MOCK_USER_STORAGE_KEY);
    } catch {
      // ignore
    }
  },

  async forgotPassword(email: string) {
    await delay(200);
    return {
      message: `If an account exists for ${email}, a password reset link has been dispatched.`,
    };
  },

  async resetPassword(_payload: { token: string; password: string }) {
    await delay(200);
    return { message: 'Your password has been updated. You may now sign in with your new credentials.' };
  },

  async changePassword(_payload: { currentPassword: string; newPassword: string }) {
    await delay(180);
    return { message: 'Password changed successfully.' };
  },

  async getMe(): Promise<UserProfile> {
    await delay(90);
    const user = currentMockUser();
    if (!user) {
      throw new ApiClientError({ code: 'UNAUTHORIZED', message: 'Not authenticated', statusCode: 401 });
    }
    return structuredClone(user);
  },

  async updateProfile(payload: Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'phone' | 'jobTitle'>>) {
    await delay(160);
    const user = currentMockUser();
    if (!user) throw new ApiClientError({ code: 'UNAUTHORIZED', message: 'Not authenticated', statusCode: 401 });
    Object.assign(user, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(user);
  },
};

export const mockUsersApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.users];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q),
      );
    }
    if (params?.status) list = list.filter((u) => u.status === params.status);
    if (params?.role) list = list.filter((u) => u.roles.includes(params.role as UserProfile['roles'][number]));
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiClientError({ code: 'NOT_FOUND', message: 'User not found', statusCode: 404 });
    return structuredClone(u);
  },
  async create(payload: Partial<UserProfile>) {
    await delay(180);
    const roles = payload.roles?.length ? payload.roles : (['DEPARTMENT_REP'] as UserProfile['roles']);
    const perms = db.roles.find((r) => r.code === roles[0])?.permissions || [];
    const created: UserProfile = {
      id: `usr-${Date.now()}`,
      email: payload.email || `user${Date.now()}@meridian.edu`,
      username: payload.username || (payload.email?.split('@')[0] ?? `user${Date.now()}`),
      firstName: payload.firstName || 'New',
      lastName: payload.lastName || 'User',
      phone: payload.phone,
      jobTitle: payload.jobTitle,
      roles,
      permissions: perms,
      status: 'ACTIVE',
      emailVerified: true,
      departmentId: payload.departmentId,
      departmentName: db.departments.find((d) => d.id === payload.departmentId)?.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.unshift(created);
    const actor = currentMockUser();
    appendAudit({
      actorId: actor?.id || 'system',
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Super Admin',
      actorRole: actor?.roles[0] || 'SUPER_ADMIN',
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: created.id,
      entityRef: created.email,
      severity: 'INFO',
      summary: `Created user account ${created.email} with role ${roles.join(', ')}.`,
    });
    return structuredClone(created);
  },
  async update(id: string, payload: Partial<UserProfile>) {
    await delay();
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiClientError({ code: 'NOT_FOUND', message: 'User not found', statusCode: 404 });
    Object.assign(u, payload, { updatedAt: new Date().toISOString() });
    if (payload.departmentId) {
      u.departmentName = db.departments.find((d) => d.id === payload.departmentId)?.name;
    }
    return structuredClone(u);
  },
  async updateRoles(id: string, roles: UserProfile['roles']) {
    await delay();
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiClientError({ code: 'NOT_FOUND', message: 'User not found', statusCode: 404 });
    u.roles = roles;
    u.permissions = Array.from(
      new Set(roles.flatMap((rc) => db.roles.find((r) => r.code === rc)?.permissions || [])),
    );
    u.updatedAt = new Date().toISOString();
    return structuredClone(u);
  },
  async updateStatus(id: string, status: UserProfile['status'], reason?: string) {
    await delay();
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiClientError({ code: 'NOT_FOUND', message: 'User not found', statusCode: 404 });
    u.status = status;
    u.updatedAt = new Date().toISOString();
    const actor = currentMockUser();
    appendAudit({
      actorId: actor?.id || 'system',
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Super Admin',
      actorRole: 'SUPER_ADMIN',
      action: `USER_STATUS_${status}`,
      entityType: 'User',
      entityId: u.id,
      entityRef: u.email,
      severity: status === 'SUSPENDED' ? 'CRITICAL' : 'WARNING',
      summary: `Changed status for ${u.email} to ${status}.${reason ? ` Reason: ${reason}` : ''}`,
    });
    return structuredClone(u);
  },
  async listRoles() {
    await delay();
    return structuredClone(db.roles);
  },
  async createRole(payload: Partial<RoleDefinition>) {
    await delay();
    const role: RoleDefinition = {
      id: `role-${Date.now()}`,
      code: (payload.code || 'CUSTOM_ROLE').toUpperCase(),
      name: payload.name || 'Custom Role',
      description: payload.description || '',
      isSystem: false,
      permissions: payload.permissions || [],
      userCount: 0,
      updatedAt: new Date().toISOString(),
    };
    db.roles.push(role);
    return structuredClone(role);
  },
  async updateRole(id: string, payload: Partial<RoleDefinition>) {
    await delay();
    const r = db.roles.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Role not found', statusCode: 404 });
    Object.assign(r, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(r);
  },
};

export const mockDepartmentsApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.departments];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter((d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q));
    }
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const d = db.departments.find((x) => x.id === id);
    if (!d) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Department not found', statusCode: 404 });
    return structuredClone(d);
  },
  async create(payload: Partial<Department>) {
    await delay();
    const dept: Department = {
      id: `dept-${Date.now()}`,
      code: (payload.code || 'NEW').toUpperCase(),
      name: payload.name || 'New Department',
      faculty: payload.faculty,
      headName: payload.headName || 'TBD',
      contactEmail: payload.contactEmail || 'dept@meridian.edu',
      contactPhone: payload.contactPhone,
      representativeIds: payload.representativeIds || [],
      representativeNames: payload.representativeNames || [],
      annualBudgetAllocated: payload.annualBudgetAllocated || '500000.00',
      currency: 'USD',
      activeRequestsCount: 0,
      activeTendersCount: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.departments.unshift(dept);
    return structuredClone(dept);
  },
  async update(id: string, payload: Partial<Department>) {
    await delay();
    const d = db.departments.find((x) => x.id === id);
    if (!d) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Department not found', statusCode: 404 });
    Object.assign(d, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(d);
  },
  async listCategories() {
    await delay();
    return structuredClone(db.categories);
  },
  async createCategory(payload: Partial<TenderCategory>) {
    await delay();
    const cat: TenderCategory = {
      id: `cat-${Date.now()}`,
      code: (payload.code || 'CAT').toUpperCase(),
      name: payload.name || 'New Category',
      description: payload.description || '',
      isActive: true,
      tenderCount: 0,
      updatedAt: new Date().toISOString(),
    };
    db.categories.push(cat);
    return structuredClone(cat);
  },
  async updateCategory(id: string, payload: Partial<TenderCategory>) {
    await delay();
    const c = db.categories.find((x) => x.id === id);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Category not found', statusCode: 404 });
    Object.assign(c, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(c);
  },
  async getSettings() {
    await delay();
    return structuredClone(db.settings);
  },
  async updateSettings(payload: Partial<SystemSettings>) {
    await delay();
    Object.assign(db.settings, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(db.settings);
  },
};

export const mockProcurementApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.requests];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.referenceNumber.toLowerCase().includes(q) ||
          r.departmentName.toLowerCase().includes(q),
      );
    }
    if (params?.status) list = list.filter((r) => r.status === params.status);
    if (params?.departmentId) list = list.filter((r) => r.departmentId === params.departmentId);
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Procurement request not found', statusCode: 404 });
    return structuredClone(r);
  },
  async create(payload: Partial<ProcurementRequest>) {
    await delay(180);
    const actor = currentMockUser();
    const cat = db.categories.find((c) => c.id === payload.categoryId);
    const seq = String(db.requests.length + 146).padStart(4, '0');
    const isSubmitted = payload.status === 'SUBMITTED';
    const created: ProcurementRequest = {
      id: `req-${Date.now()}`,
      referenceNumber: `UNI/PR/2026/${seq}`,
      departmentId: actor?.departmentId || 'dept-biomed',
      departmentName: actor?.departmentName || 'Faculty of Biomedical Engineering',
      requesterId: actor?.id || 'usr-dept-1',
      requesterName: actor ? `${actor.firstName} ${actor.lastName}` : 'Dr. Marcus Okafor',
      title: payload.title || 'Untitled Procurement Request',
      justification: payload.justification || '',
      description: payload.description || '',
      specifications: payload.specifications || '',
      quantity: payload.quantity || 1,
      unit: payload.unit || 'Units',
      estimatedBudget: payload.estimatedBudget || '0.00',
      currency: 'USD',
      requiredByDate: payload.requiredByDate || new Date().toISOString().slice(0, 10),
      categoryId: payload.categoryId,
      categoryName: cat?.name,
      status: isSubmitted ? 'SUBMITTED' : 'DRAFT',
      allowedTransitions: isSubmitted ? ['UNDER_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED'] : ['SUBMITTED'],
      items: payload.items || [],
      attachments: payload.attachments || [],
      comments: [],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          status: isSubmitted ? 'SUBMITTED' : 'DRAFT',
          title: isSubmitted ? 'Procurement Request Submitted' : 'Procurement Request Draft Saved',
          actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Department Representative',
          actorRole: 'DEPARTMENT_REP',
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.requests.unshift(created);
    return structuredClone(created);
  },
  async update(id: string, payload: Partial<ProcurementRequest>) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    Object.assign(r, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(r);
  },
  async submit(id: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    const nextStatus = r.status === 'CHANGES_REQUESTED' ? 'RESUBMITTED' : 'SUBMITTED';
    r.status = nextStatus;
    r.allowedTransitions = ['UNDER_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED'];
    const actor = currentMockUser();
    r.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: nextStatus,
      title: nextStatus === 'RESUBMITTED' ? 'Request Resubmitted with Revisions' : 'Request Submitted for Review',
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : r.requesterName,
      actorRole: 'DEPARTMENT_REP',
      timestamp: new Date().toISOString(),
    });
    r.updatedAt = new Date().toISOString();
    return structuredClone(r);
  },
  async approve(id: string, reason: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    r.status = 'APPROVED';
    r.allowedTransitions = ['CONVERTED_TO_TENDER'];
    const actor = currentMockUser();
    r.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'APPROVED',
      title: 'Procurement Request Approved',
      reason,
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    r.updatedAt = new Date().toISOString();
    return structuredClone(r);
  },
  async reject(id: string, reason: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    r.status = 'REJECTED';
    r.allowedTransitions = [];
    const actor = currentMockUser();
    r.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'REJECTED',
      title: 'Procurement Request Rejected',
      reason,
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    r.updatedAt = new Date().toISOString();
    return structuredClone(r);
  },
  async requestChanges(id: string, reason: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    r.status = 'CHANGES_REQUESTED';
    r.allowedTransitions = ['RESUBMITTED'];
    const actor = currentMockUser();
    r.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'CHANGES_REQUESTED',
      title: 'Changes Requested by Procurement',
      reason,
      actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    r.updatedAt = new Date().toISOString();
    return structuredClone(r);
  },
  async addComment(id: string, message: string) {
    await delay();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    const actor = currentMockUser();
    r.comments.push({
      id: `cm-${Date.now()}`,
      authorId: actor?.id || 'usr-proc-1',
      authorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Staff Member',
      authorRole: actor?.roles[0] || 'PROCUREMENT_OFFICER',
      message,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(r);
  },
  async convertToTender(id: string): Promise<Tender> {
    await delay(200);
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Request not found', statusCode: 404 });
    const seq = String(db.tenders.length + 48).padStart(3, '0');
    const tender: Tender = {
      id: `tnd-${Date.now()}`,
      referenceNumber: `UNI/PROC/2026/${seq}`,
      title: r.title,
      description: r.description,
      scopeOfWork: r.justification,
      technicalSpecifications: r.specifications,
      departmentId: r.departmentId,
      departmentName: r.departmentName,
      categoryId: r.categoryId || 'cat-lab',
      categoryName: r.categoryName || 'Laboratory & Scientific Equipment',
      procurementType: 'OPEN_COMPETITIVE',
      evaluationMethod: 'TWO_ENVELOPE_WEIGHTED',
      twoEnvelopeEnabled: true,
      estimatedBudget: r.estimatedBudget,
      currency: r.currency,
      status: 'DRAFT',
      allowedTransitions: ['PUBLISHED', 'CANCELLED'],
      publicationDate: new Date().toISOString(),
      clarificationDeadline: new Date(Date.now() + 10 * 86400000).toISOString(),
      submissionDeadline: new Date(Date.now() + 21 * 86400000).toISOString(),
      openingSchedule: new Date(Date.now() + 22 * 86400000).toISOString(),
      validityPeriodDays: 90,
      submissionInstructions: 'Submit technical and financial proposals via the electronic bid workspace.',
      eligibilityRequirements: ['Active university vendor verification required.'],
      requiredDocuments: [
        { code: 'TECH', label: 'Technical Specification Compliance', required: true, envelope: 'TECHNICAL' },
        { code: 'FIN', label: 'Financial Pricing Schedule', required: true, envelope: 'FINANCIAL' },
      ],
      lineItems: r.items.map((item, i) => ({
        id: `li-${Date.now()}-${i}`,
        itemNumber: `1.${i + 1}`,
        description: item.name,
        specification: item.specification,
        quantity: item.quantity,
        unit: item.unit,
      })),
      evaluationCriteria: [
        { id: `crit-${Date.now()}-1`, name: 'Technical Compliance & Specifications', description: 'Alignment with department specifications.', category: 'TECHNICAL', weightPercent: 60, maxScore: 100, passThreshold: 70 },
        { id: `crit-${Date.now()}-2`, name: 'Evaluated Financial Cost', description: 'Total evaluated price.', category: 'FINANCIAL', weightPercent: 40, maxScore: 100 },
      ],
      publicDocuments: [],
      amendments: [],
      clarifications: [],
      timeline: [
        { id: `tl-${Date.now()}`, status: 'DRAFT', title: `Converted from Request ${r.referenceNumber}`, actorName: 'Elena Chen', actorRole: 'PROCUREMENT_OFFICER', timestamp: new Date().toISOString() },
      ],
      sourceRequestId: r.id,
      sourceRequestRef: r.referenceNumber,
      bidCount: 0,
      createdByName: 'Elena Chen',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.tenders.unshift(tender);
    r.status = 'CONVERTED_TO_TENDER';
    r.convertedTenderId = tender.id;
    r.convertedTenderRef = tender.referenceNumber;
    r.allowedTransitions = [];
    r.timeline.unshift({
      id: `tl-conv-${Date.now()}`,
      status: 'CONVERTED_TO_TENDER',
      title: `Converted to Tender Draft ${tender.referenceNumber}`,
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(tender);
  },
};

export const mockTendersApi = {
  async listPublic(params?: ListQueryParams) {
    await delay();
    // Public visitors NEVER see DRAFT or internal-only tenders
    let list = db.tenders.filter((t) => !['DRAFT', 'PENDING_APPROVAL'].includes(t.status));
    list = applyTenderFilters(list, params);
    return paginate(list, params);
  },
  async list(params?: ListQueryParams) {
    await delay();
    const list = applyTenderFilters([...db.tenders], params);
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    return structuredClone(t);
  },
  async create(payload: Partial<Tender>) {
    await delay(200);
    const dept = db.departments.find((d) => d.id === payload.departmentId);
    const cat = db.categories.find((c) => c.id === payload.categoryId);
    const actor = currentMockUser();
    const status = payload.status || 'DRAFT';
    const created: Tender = {
      id: `tnd-${Date.now()}`,
      referenceNumber: payload.referenceNumber || `UNI/PROC/2026/${String(db.tenders.length + 50).padStart(3, '0')}`,
      title: payload.title || 'New Tender',
      description: payload.description || '',
      scopeOfWork: payload.scopeOfWork || '',
      technicalSpecifications: payload.technicalSpecifications || '',
      departmentId: payload.departmentId || 'dept-it',
      departmentName: dept?.name || 'Information Technology & Digital Campus',
      categoryId: payload.categoryId || 'cat-it',
      categoryName: cat?.name || 'IT Infrastructure & Cloud Hardware',
      procurementType: payload.procurementType || 'OPEN_COMPETITIVE',
      evaluationMethod: payload.evaluationMethod || 'TWO_ENVELOPE_WEIGHTED',
      twoEnvelopeEnabled: payload.twoEnvelopeEnabled ?? true,
      estimatedBudget: payload.estimatedBudget,
      currency: 'USD',
      status,
      allowedTransitions: status === 'OPEN' ? ['CLOSED', 'SUSPENDED', 'CANCELLED'] : ['PUBLISHED', 'OPEN', 'CANCELLED'],
      publicationDate: payload.publicationDate || new Date().toISOString(),
      clarificationDeadline: payload.clarificationDeadline || new Date(Date.now() + 7 * 86400000).toISOString(),
      submissionDeadline: payload.submissionDeadline || new Date(Date.now() + 21 * 86400000).toISOString(),
      openingSchedule: payload.openingSchedule,
      validityPeriodDays: payload.validityPeriodDays || 90,
      submissionInstructions: payload.submissionInstructions || '',
      eligibilityRequirements: payload.eligibilityRequirements || [],
      requiredDocuments: payload.requiredDocuments || [],
      lineItems: payload.lineItems || [],
      evaluationCriteria: payload.evaluationCriteria || [],
      publicDocuments: payload.publicDocuments || [],
      amendments: [],
      clarifications: [],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          status,
          title: status === 'OPEN' ? 'Tender Published & Open' : 'Tender Draft Created',
          actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Elena Chen',
          actorRole: 'PROCUREMENT_OFFICER',
          timestamp: new Date().toISOString(),
        },
      ],
      bidCount: 0,
      vendorEligibility: { isEligible: true, reasons: ['Verified vendor eligible'], checkedAt: new Date().toISOString() },
      createdByName: actor ? `${actor.firstName} ${actor.lastName}` : 'Elena Chen',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.tenders.unshift(created);
    return structuredClone(created);
  },
  async update(id: string, payload: Partial<Tender>) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    Object.assign(t, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(t);
  },
  async publish(id: string) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    t.status = 'OPEN';
    t.publicationDate = new Date().toISOString();
    t.allowedTransitions = ['CLOSED', 'SUSPENDED', 'CANCELLED'];
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'OPEN',
      title: 'Tender Published on Public Portal',
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async amend(id: string, payload: { title: string; summary: string; reason: string }) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    const num = t.amendments.length + 1;
    t.amendments.unshift({
      id: `amd-${Date.now()}`,
      amendmentNumber: num,
      title: payload.title,
      summary: payload.summary,
      reason: payload.reason,
      publishedByName: 'Elena Chen',
      publishedAt: new Date().toISOString(),
    });
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: t.status,
      title: `Amendment #${num}: ${payload.title}`,
      description: payload.summary,
      reason: payload.reason,
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async extendDeadline(id: string, payload: { newDeadline: string; reason: string }) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    const prev = t.submissionDeadline;
    t.submissionDeadline = new Date(payload.newDeadline).toISOString();
    const num = t.amendments.length + 1;
    t.amendments.unshift({
      id: `amd-${Date.now()}`,
      amendmentNumber: num,
      title: 'Submission Deadline Extended',
      summary: `Deadline extended to ${t.submissionDeadline.slice(0, 10)}.`,
      reason: payload.reason,
      previousDeadline: prev,
      newDeadline: t.submissionDeadline,
      publishedByName: 'Elena Chen',
      publishedAt: new Date().toISOString(),
    });
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: t.status,
      title: 'Submission Deadline Extended',
      reason: payload.reason,
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async suspend(id: string, reason: string) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    t.status = 'SUSPENDED';
    t.allowedTransitions = ['OPEN', 'CANCELLED'];
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'SUSPENDED',
      title: 'Tender Suspended',
      reason,
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async cancel(id: string, reason: string) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    t.status = 'CANCELLED';
    t.allowedTransitions = [];
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'CANCELLED',
      title: 'Tender Cancelled',
      reason,
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async close(id: string) {
    await delay();
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    t.status = 'CLOSED';
    t.allowedTransitions = ['OPENING'];
    t.timeline.unshift({
      id: `tl-${Date.now()}`,
      status: 'CLOSED',
      title: 'Tender Closed for Submissions',
      actorName: 'Elena Chen',
      actorRole: 'PROCUREMENT_OFFICER',
      timestamp: new Date().toISOString(),
    });
    return structuredClone(t);
  },
  async toggleSave(id: string) {
    await delay(80);
    const t = db.tenders.find((x) => x.id === id);
    if (!t) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    t.isSavedByVendor = !t.isSavedByVendor;
    return { saved: Boolean(t.isSavedByVendor) };
  },
};

function applyTenderFilters(list: Tender[], params?: ListQueryParams): Tender[] {
  let out = list;
  if (params?.search) {
    const q = String(params.search).toLowerCase();
    out = out.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.referenceNumber.toLowerCase().includes(q) ||
        t.departmentName.toLowerCase().includes(q),
    );
  }
  if (params?.departmentId) out = out.filter((t) => t.departmentId === params.departmentId);
  if (params?.categoryId) out = out.filter((t) => t.categoryId === params.categoryId);
  if (params?.status) out = out.filter((t) => t.status === params.status);
  if (params?.savedOnly) out = out.filter((t) => t.isSavedByVendor);
  if (params?.dateFrom) {
    const fromMs = new Date(String(params.dateFrom)).getTime();
    out = out.filter((t) => new Date(t.publicationDate).getTime() >= fromMs);
  }
  if (params?.dateTo) {
    const toMs = new Date(String(params.dateTo)).getTime() + 86400000;
    out = out.filter((t) => new Date(t.submissionDeadline).getTime() <= toMs);
  }
  if (params?.sortBy === 'deadline') {
    out.sort((a, b) =>
      params.sortOrder === 'desc'
        ? b.submissionDeadline.localeCompare(a.submissionDeadline)
        : a.submissionDeadline.localeCompare(b.submissionDeadline),
    );
  } else if (params?.sortBy === 'published') {
    out.sort((a, b) =>
      params.sortOrder === 'asc'
        ? a.publicationDate.localeCompare(b.publicationDate)
        : b.publicationDate.localeCompare(a.publicationDate),
    );
  }
  return out;
}

export const mockVendorsApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.vendors];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (v) =>
          v.legalName.toLowerCase().includes(q) ||
          v.registrationNumber.toLowerCase().includes(q) ||
          v.taxId.toLowerCase().includes(q),
      );
    }
    if (params?.status) list = list.filter((v) => v.verificationStatus === params.status);
    return paginate(list, params);
  },
  async getMyProfile() {
    await delay();
    const user = currentMockUser();
    const v = db.vendors.find((x) => x.id === user?.vendorId) || db.vendors[0];
    return structuredClone(v);
  },
  async updateMyProfile(payload: Partial<VendorProfile>) {
    await delay(180);
    const user = currentMockUser();
    const v = db.vendors.find((x) => x.id === user?.vendorId) || db.vendors[0];
    Object.assign(v, payload, { updatedAt: new Date().toISOString() });
    return structuredClone(v);
  },
  async getById(id: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    return structuredClone(v);
  },
  async verify(id: string, notes: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    v.verificationStatus = 'APPROVED';
    v.reviewerNotes = notes;
    v.verifiedAt = new Date().toISOString();
    const u = db.users.find((x) => x.vendorId === id);
    if (u) u.status = 'ACTIVE';
    return structuredClone(v);
  },
  async reject(id: string, reason: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    v.verificationStatus = 'REJECTED';
    v.reviewerNotes = reason;
    return structuredClone(v);
  },
  async requestInfo(id: string, notes: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    v.verificationStatus = 'INFO_REQUESTED';
    v.reviewerNotes = notes;
    return structuredClone(v);
  },
  async suspend(id: string, reason: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    v.verificationStatus = 'SUSPENDED';
    v.reviewerNotes = reason;
    return structuredClone(v);
  },
  async reinstate(id: string, reason: string) {
    await delay();
    const v = db.vendors.find((x) => x.id === id);
    if (!v) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Vendor not found', statusCode: 404 });
    v.verificationStatus = 'APPROVED';
    v.reviewerNotes = `Reinstated: ${reason}`;
    return structuredClone(v);
  },
};

export const mockBidsApi = {
  async listMyBids(params?: ListQueryParams) {
    await delay();
    const user = currentMockUser();
    // Strict confidentiality: vendor sees ONLY its own bids
    const vendorId = user?.vendorId || 'vnd-1';
    let list = db.bids.filter((b) => b.vendorId === vendorId);
    if (params?.status) list = list.filter((b) => b.status === params.status);
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const b = db.bids.find((x) => x.id === id);
    if (!b) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Bid not found', statusCode: 404 });
    return structuredClone(b);
  },
  async createDraft(tenderId: string, payload: { eligibilityConfirmed: boolean; declarationsAccepted: boolean }) {
    await delay(180);
    const tender = db.tenders.find((t) => t.id === tenderId);
    if (!tender) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Tender not found', statusCode: 404 });
    if (tender.status !== 'OPEN' || new Date(tender.submissionDeadline).getTime() <= Date.now()) {
      throw new ApiClientError({
        code: 'DEADLINE_EXPIRED',
        message: 'Server-enforced submission deadline has passed. New bids cannot be created.',
        statusCode: 400,
      });
    }
    const existing = db.bids.find((b) => b.tenderId === tenderId && b.vendorId === 'vnd-1');
    if (existing) return structuredClone(existing);

    const draft: Bid = {
      id: `bid-${Date.now()}`,
      tenderId: tender.id,
      tenderReference: tender.referenceNumber,
      tenderTitle: tender.title,
      tenderDeadline: tender.submissionDeadline,
      twoEnvelopeEnabled: tender.twoEnvelopeEnabled,
      vendorId: 'vnd-1',
      vendorName: 'Apex Scientific Instruments Ltd.',
      status: 'DRAFT',
      version: 1,
      eligibilityConfirmed: payload.eligibilityConfirmed,
      declarationsAccepted: payload.declarationsAccepted,
      technicalProposalSummary: '',
      technicalResponses: tender.evaluationCriteria
        .filter((c) => c.category === 'TECHNICAL')
        .map((c) => ({
          criterionId: c.id,
          criterionName: c.name,
          responseText: '',
          complianceStatus: 'COMPLIANT',
        })),
      financialProposalVisible: true,
      financialLines: tender.lineItems.map((li) => ({
        lineItemId: li.id,
        itemNumber: li.itemNumber,
        description: li.description,
        quantity: li.quantity,
        unit: li.unit,
        unitPrice: '0.00',
        taxRatePercent: '0.00',
        lineTotal: '0.00',
      })),
      subtotalAmount: '0.00',
      taxAmount: '0.00',
      totalAmount: '0.00',
      currency: tender.currency,
      deliveryTimeDays: 30,
      commercialTerms: '',
      documents: [],
      canWithdraw: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.bids.unshift(draft);
    return structuredClone(draft);
  },
  async saveDraft(id: string, payload: Partial<Bid>) {
    await delay(150);
    const b = db.bids.find((x) => x.id === id);
    if (!b) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Bid not found', statusCode: 404 });
    Object.assign(b, payload, { updatedAt: new Date().toISOString() });
    // Simulate authoritative backend decimal calculation (integer cents to avoid floating-point drift)
    if (b.financialLines) {
      let subtotalCents = 0;
      let taxCents = 0;
      b.financialLines = b.financialLines.map((line) => {
        const unitCents = Math.round(Number(line.unitPrice || 0) * 100);
        const lineSubCents = unitCents * Number(line.quantity || 0);
        const lineTaxCents = Math.round((lineSubCents * Number(line.taxRatePercent || 0)) / 100);
        subtotalCents += lineSubCents;
        taxCents += lineTaxCents;
        return {
          ...line,
          lineTotal: ((lineSubCents + lineTaxCents) / 100).toFixed(2),
        };
      });
      b.subtotalAmount = (subtotalCents / 100).toFixed(2);
      b.taxAmount = (taxCents / 100).toFixed(2);
      b.totalAmount = ((subtotalCents + taxCents) / 100).toFixed(2);
    }
    return structuredClone(b);
  },
  async submit(id: string): Promise<{ bid: Bid; receipt: BidSubmissionReceipt }> {
    await delay(260);
    const b = db.bids.find((x) => x.id === id);
    if (!b) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Bid not found', statusCode: 404 });
    if (new Date(b.tenderDeadline).getTime() <= Date.now()) {
      throw new ApiClientError({
        code: 'DEADLINE_EXPIRED',
        message: 'Server-enforced submission deadline passed. Bid rejected.',
        statusCode: 400,
      });
    }
    const now = new Date().toISOString();
    const receipt: BidSubmissionReceipt = {
      receiptNumber: `RCPT-2026-${b.tenderReference.slice(-3)}-${Math.floor(1000 + Math.random() * 9000)}`,
      bidId: b.id,
      tenderId: b.tenderId,
      tenderReference: b.tenderReference,
      tenderTitle: b.tenderTitle,
      vendorName: b.vendorName,
      submittedAt: now,
      checksumHash: `sha256:${Math.random().toString(16).slice(2, 18)}${Math.random().toString(16).slice(2, 18)}`,
      status: 'RECEIVED_LOCKED',
    };
    b.status = 'RECEIVED_LOCKED';
    b.submittedAt = now;
    b.receipt = receipt;
    b.canWithdraw = true;
    b.updatedAt = now;

    const tender = db.tenders.find((t) => t.id === b.tenderId);
    if (tender) tender.bidCount = (tender.bidCount || 0) + 1;

    appendAudit({
      actorId: 'usr-vendor-1',
      actorName: 'Tariq Al-Mansoor',
      actorRole: 'VENDOR',
      action: 'BID_SUBMITTED',
      entityType: 'Bid',
      entityId: b.id,
      entityRef: receipt.receiptNumber,
      severity: 'INFO',
      summary: `Bid locked and immutable receipt ${receipt.receiptNumber} generated for ${b.tenderReference}.`,
    });
    return { bid: structuredClone(b), receipt };
  },
  async withdraw(id: string, reason: string) {
    await delay();
    const b = db.bids.find((x) => x.id === id);
    if (!b) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Bid not found', statusCode: 404 });
    b.status = 'WITHDRAWN';
    b.canWithdraw = false;
    b.updatedAt = new Date().toISOString();
    appendAudit({
      actorId: 'usr-vendor-1',
      actorName: 'Tariq Al-Mansoor',
      actorRole: 'VENDOR',
      action: 'BID_WITHDRAWN',
      entityType: 'Bid',
      entityId: b.id,
      entityRef: b.tenderReference,
      severity: 'WARNING',
      summary: `Vendor withdrew bid prior to deadline. Reason: ${reason}`,
    });
    return structuredClone(b);
  },
};

export const mockEvaluationApi = {
  async listOpeningEvents(tenderId: string) {
    await delay();
    return structuredClone(db.openingEvents.filter((e) => !tenderId || e.tenderId === tenderId));
  },
  async recordOpeningEvent(eventId: string, payload: Partial<OpeningEvent>) {
    await delay(180);
    const ev = db.openingEvents.find((x) => x.id === eventId);
    if (!ev) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Opening event not found', statusCode: 404 });
    Object.assign(ev, payload, {
      status: 'COMPLETED',
      openedAt: new Date().toISOString(),
      recordedByName: 'Prof. Hannah Lindqvist',
    });
    // If financial opening completed, unlock financial figures in evaluations for qualified bids
    if (ev.stage === 'FINANCIAL') {
      db.evaluations.forEach((e) => {
        if (e.tenderId === ev.tenderId && e.technicalPassed) {
          e.financialTotal = e.bidId === 'bid-ext-301' ? '1385000.00' : '1422000.00';
          e.combinedWeightedScore = e.bidId === 'bid-ext-301' ? '92.40' : '83.10';
        }
      });
    }
    return structuredClone(ev);
  },
  async listConflicts() {
    await delay();
    return structuredClone(db.conflicts);
  },
  async submitConflict(payload: { tenderId: string; hasConflict: boolean; details?: string }) {
    await delay(150);
    const tender = db.tenders.find((t) => t.id === payload.tenderId);
    const entry: ConflictDeclaration = {
      id: `coi-${Date.now()}`,
      tenderId: payload.tenderId,
      tenderReference: tender?.referenceNumber || 'UNI/PROC/2026/036',
      committeeMemberId: 'usr-committee-1',
      committeeMemberName: 'Prof. Hannah Lindqvist',
      hasConflict: payload.hasConflict,
      details: payload.details,
      declaredAt: new Date().toISOString(),
    };
    db.conflicts.unshift(entry);
    return structuredClone(entry);
  },
  async listEvaluationsForTender(tenderId: string) {
    await delay();
    return structuredClone(db.evaluations.filter((e) => !tenderId || e.tenderId === tenderId));
  },
  async saveScore(bidId: string, payload: Partial<BidEvaluationRecord>) {
    await delay(160);
    const rec = db.evaluations.find((e) => e.bidId === bidId);
    if (!rec) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Evaluation record not found', statusCode: 404 });
    if (rec.isFinalized) {
      throw new ApiClientError({ code: 'LOCKED', message: 'Finalized evaluations are locked and require audited reopening.', statusCode: 409 });
    }
    Object.assign(rec, payload, { updatedAt: new Date().toISOString() });
    if (rec.scores.length > 0) {
      const totalWeight = rec.scores.reduce((acc, s) => acc + s.weightPercent, 0) || 1;
      const weighted = rec.scores.reduce((acc, s) => acc + (s.score * s.weightPercent) / totalWeight, 0);
      rec.technicalTotal = weighted.toFixed(2);
      rec.technicalPassed = rec.scores.every((s) => s.compliance !== 'FAIL' && s.score >= (s.passThreshold ?? 0));
    }
    return structuredClone(rec);
  },
  async finalizeEvaluation(evalId: string) {
    await delay();
    const rec = db.evaluations.find((e) => e.id === evalId);
    if (!rec) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Evaluation not found', statusCode: 404 });
    rec.isFinalized = true;
    rec.finalizedAt = new Date().toISOString();
    return structuredClone(rec);
  },
  async submitRecommendation(tenderId: string, payload: Partial<EvaluationRecommendation>) {
    await delay(220);
    const tender = db.tenders.find((t) => t.id === tenderId);
    const rec: EvaluationRecommendation = {
      id: `rec-${Date.now()}`,
      tenderId,
      tenderReference: tender?.referenceNumber || 'UNI/PROC/2026/036',
      tenderTitle: tender?.title || 'Evaluated Tender',
      recommendedBidId: payload.recommendedBidId || 'bid-ext-301',
      recommendedVendorId: payload.recommendedVendorId || 'vnd-3',
      recommendedVendorName: payload.recommendedVendorName || 'Helios Campus Energy Partners LLC',
      recommendedAmount: payload.recommendedAmount || '1385000.00',
      currency: 'USD',
      rationale: payload.rationale || '',
      committeeChairName: 'Prof. Hannah Lindqvist',
      status: 'SUBMITTED_FOR_APPROVAL',
      attachments: [],
      submittedAt: new Date().toISOString(),
      locked: true,
    };
    if (tender) tender.status = 'PENDING_AWARD_APPROVAL';
    db.approvals.unshift({
      id: `apr-${Date.now()}`,
      tenderId,
      tenderReference: rec.tenderReference,
      tenderTitle: rec.tenderTitle,
      departmentName: tender?.departmentName || 'Campus Facilities',
      estimatedBudget: tender?.estimatedBudget || '1450000.00',
      recommendedVendorId: rec.recommendedVendorId,
      recommendedVendorName: rec.recommendedVendorName,
      recommendedAmount: rec.recommendedAmount,
      currency: 'USD',
      recommendationRationale: rec.rationale,
      evaluationSummary: 'Committee evaluation completed and locked for Approver review.',
      status: 'SUBMITTED_FOR_APPROVAL',
      decisions: [],
      supportingDocuments: [],
      submittedAt: rec.submittedAt,
      updatedAt: rec.submittedAt,
    });
    db.evaluations.filter((e) => e.tenderId === tenderId).forEach((e) => {
      e.isFinalized = true;
      e.finalizedAt = rec.submittedAt;
    });
    return rec;
  },
};

export const mockApprovalsApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.approvals];
    if (params?.status) list = list.filter((a) => a.status === params.status);
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const a = db.approvals.find((x) => x.id === id);
    if (!a) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Approval record not found', statusCode: 404 });
    return structuredClone(a);
  },
  async approve(id: string, reason: string) {
    await delay(180);
    const a = db.approvals.find((x) => x.id === id);
    if (!a) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Approval record not found', statusCode: 404 });
    a.status = 'APPROVED';
    a.decisions.unshift({
      id: `dec-${Date.now()}`,
      approverId: 'usr-approver-1',
      approverName: 'Dr. Rebecca Brooks',
      approverTitle: 'VP Finance & Procurement Head',
      decision: 'APPROVED',
      reason,
      decidedAt: new Date().toISOString(),
    });
    a.updatedAt = new Date().toISOString();
    return structuredClone(a);
  },
  async reject(id: string, reason: string) {
    await delay(180);
    const a = db.approvals.find((x) => x.id === id);
    if (!a) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Approval record not found', statusCode: 404 });
    a.status = 'REJECTED';
    a.decisions.unshift({
      id: `dec-${Date.now()}`,
      approverId: 'usr-approver-1',
      approverName: 'Dr. Rebecca Brooks',
      approverTitle: 'VP Finance & Procurement Head',
      decision: 'REJECTED',
      reason,
      decidedAt: new Date().toISOString(),
    });
    a.updatedAt = new Date().toISOString();
    return structuredClone(a);
  },
  async returnForRevision(id: string, reason: string) {
    await delay(180);
    const a = db.approvals.find((x) => x.id === id);
    if (!a) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Approval record not found', statusCode: 404 });
    a.status = 'RETURNED_FOR_REVISION';
    a.decisions.unshift({
      id: `dec-${Date.now()}`,
      approverId: 'usr-approver-1',
      approverName: 'Dr. Rebecca Brooks',
      approverTitle: 'VP Finance & Procurement Head',
      decision: 'RETURNED_FOR_REVISION',
      reason,
      decidedAt: new Date().toISOString(),
    });
    a.updatedAt = new Date().toISOString();
    return structuredClone(a);
  },
  async createAward(tenderId: string, payload: Partial<PublicAwardNotice>) {
    await delay(200);
    const tender = db.tenders.find((t) => t.id === tenderId);
    const award: PublicAwardNotice = {
      id: `awd-${Date.now()}`,
      awardReference: `AWD/2026/${String(db.publicAwards.length + 21).padStart(3, '0')}`,
      tenderId,
      tenderReference: tender?.referenceNumber || payload.tenderReference || 'UNI/PROC/2026/029',
      tenderTitle: tender?.title || payload.tenderTitle || 'Awarded Tender',
      departmentName: tender?.departmentName || 'Information Technology & Digital Campus',
      categoryName: tender?.categoryName || 'IT Infrastructure & Cloud Hardware',
      winningVendorName: payload.winningVendorName,
      awardAmount: payload.awardAmount,
      currency: 'USD',
      awardDate: new Date().toISOString(),
      rationaleSummary: payload.rationaleSummary || '',
      conditions: payload.conditions,
      isPublished: Boolean(payload.isPublished),
      publishedAt: payload.isPublished ? new Date().toISOString() : undefined,
      contractCreated: false,
    };
    db.publicAwards.unshift(award);
    if (tender) tender.status = 'AWARDED';
    const appr = db.approvals.find((a) => a.tenderId === tenderId);
    if (appr) appr.status = 'AWARD_PUBLISHED';
    return structuredClone(award);
  },
  async listPublicAwards(params?: ListQueryParams) {
    await delay();
    let list = db.publicAwards.filter((a) => a.isPublished);
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (a) =>
          a.tenderTitle.toLowerCase().includes(q) ||
          a.awardReference.toLowerCase().includes(q) ||
          (a.winningVendorName?.toLowerCase().includes(q) ?? false),
      );
    }
    if (params?.departmentId) {
      const dept = db.departments.find((d) => d.id === params.departmentId);
      if (dept) list = list.filter((a) => a.departmentName === dept.name);
    }
    return paginate(list, params);
  },
  async getPublicAwardById(id: string) {
    await delay();
    const a = db.publicAwards.find((x) => x.id === id);
    if (!a) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Award notice not found', statusCode: 404 });
    return structuredClone(a);
  },
};

export const mockContractsApi = {
  async list(params?: ListQueryParams) {
    await delay();
    let list = [...db.contracts];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (c) =>
          c.contractNumber.toLowerCase().includes(q) ||
          c.tenderTitle.toLowerCase().includes(q) ||
          c.vendorName.toLowerCase().includes(q),
      );
    }
    if (params?.status) list = list.filter((c) => c.status === params.status);
    return paginate(list, params);
  },
  async getById(id: string) {
    await delay();
    const c = db.contracts.find((x) => x.id === id);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    return structuredClone(c);
  },
  async create(payload: Partial<Contract>) {
    await delay(180);
    const award = db.publicAwards.find((a) => a.id === payload.awardId);
    const created: Contract = {
      id: `con-${Date.now()}`,
      contractNumber: payload.contractNumber || `CON-2026-${String(db.contracts.length + 25).padStart(3, '0')}`,
      tenderId: award?.tenderId || payload.tenderId || 'tnd-4',
      tenderReference: award?.tenderReference || 'UNI/PROC/2026/029',
      tenderTitle: award?.tenderTitle || 'Awarded University Contract',
      awardId: award?.id || payload.awardId || 'awd-1',
      vendorId: 'vnd-4',
      vendorName: award?.winningVendorName || 'Stratos Compute & Networks Inc.',
      departmentId: 'dept-it',
      departmentName: award?.departmentName || 'Information Technology & Digital Campus',
      contractAmount: award?.awardAmount || payload.contractAmount || '884500.00',
      currency: 'USD',
      startDate: payload.startDate || new Date().toISOString().slice(0, 10),
      endDate: payload.endDate || new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
      status: 'ACTIVE',
      termsSummary: payload.termsSummary || '',
      milestoneProgressPercent: 0,
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: 'Kickoff & Equipment Delivery',
          description: 'Initial hardware/service mobilization and compliance check.',
          dueDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
          deliverableStatus: 'PENDING',
        },
      ],
      documents: [],
      variations: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.contracts.unshift(created);
    if (award) award.contractCreated = true;
    return structuredClone(created);
  },
  async addMilestone(contractId: string, payload: Partial<ContractMilestone>) {
    await delay();
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    c.milestones.push({
      id: `ms-${Date.now()}`,
      title: payload.title || 'New Milestone',
      description: payload.description || '',
      dueDate: payload.dueDate || new Date().toISOString().slice(0, 10),
      deliverableStatus: 'PENDING',
      paymentTrackingAmount: payload.paymentTrackingAmount,
    });
    recalcContractProgress(c);
    return structuredClone(c);
  },
  async acceptMilestone(contractId: string, milestoneId: string, notes: string) {
    await delay();
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    const ms = c.milestones.find((m) => m.id === milestoneId);
    if (ms) {
      ms.deliverableStatus = 'ACCEPTED';
      ms.acceptedAt = new Date().toISOString();
      ms.acceptedByName = 'Elena Chen';
      ms.notes = notes;
    }
    recalcContractProgress(c);
    return structuredClone(c);
  },
  async recordVariation(
    contractId: string,
    payload: { type: 'EXTENSION' | 'SCOPE_VARIATION' | 'DISPUTE' | 'TERMINATION'; summary: string; reason: string },
  ) {
    await delay();
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    c.variations.unshift({
      id: `var-${Date.now()}`,
      ...payload,
      recordedByName: 'Elena Chen',
      recordedAt: new Date().toISOString(),
    });
    if (payload.type === 'DISPUTE') c.status = 'DISPUTED';
    if (payload.type === 'TERMINATION') c.status = 'TERMINATED';
    return structuredClone(c);
  },
  async submitPerformanceReview(
    contractId: string,
    payload: { qualityRating: number; timelinessRating: number; complianceRating: number; comments: string },
  ) {
    await delay();
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    c.performanceReview = {
      id: `perf-${Date.now()}`,
      ...payload,
      overallScore: Number(((payload.qualityRating + payload.timelinessRating + payload.complianceRating) / 3).toFixed(1)),
      reviewedByName: 'Elena Chen',
      reviewedAt: new Date().toISOString(),
    };
    return structuredClone(c);
  },
  async complete(contractId: string, _reason: string) {
    await delay();
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Contract not found', statusCode: 404 });
    c.status = 'COMPLETED';
    c.milestoneProgressPercent = 100;
    return structuredClone(c);
  },
};

function recalcContractProgress(c: Contract) {
  if (c.milestones.length === 0) {
    c.milestoneProgressPercent = 0;
    return;
  }
  const accepted = c.milestones.filter((m) => m.deliverableStatus === 'ACCEPTED').length;
  c.milestoneProgressPercent = Math.round((accepted / c.milestones.length) * 100);
}

export const mockDocumentsApi = {
  async list(params?: ListQueryParams) {
    await delay();
    const allDocs: DocumentItem[] = [
      ...db.tenders.flatMap((t) => t.publicDocuments),
      ...db.requests.flatMap((r) => r.attachments),
      ...db.vendors.flatMap((v) => v.documents),
      ...db.contracts.flatMap((c) => c.documents),
    ];
    let filtered = allDocs;
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      filtered = filtered.filter((d) => d.fileName.toLowerCase().includes(q) || (d.relatedEntityRef?.toLowerCase().includes(q) ?? false));
    }
    return paginate(filtered, params);
  },
  async uploadFile(
    file: File,
    meta: { relatedEntityType: DocumentItem['relatedEntityType']; relatedEntityId: string; documentType: string; accessScope: DocumentItem['accessScope'] },
    onProgress?: (pct: number) => void,
  ): Promise<DocumentItem> {
    onProgress?.(35);
    await delay(140);
    onProgress?.(80);
    await delay(140);
    onProgress?.(100);
    const actor = currentMockUser();
    const doc: DocumentItem = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size,
      documentType: meta.documentType,
      version: 1,
      accessScope: meta.accessScope,
      relatedEntityType: meta.relatedEntityType,
      relatedEntityId: meta.relatedEntityId,
      uploadedById: actor?.id || 'usr-vendor-1',
      uploadedByName: actor ? `${actor.firstName} ${actor.lastName}` : 'Current User',
      uploadedAt: new Date().toISOString(),
      verificationStatus: meta.relatedEntityType === 'VENDOR' ? 'PENDING' : undefined,
      scanStatus: 'CLEAN',
    };
    if (meta.relatedEntityType === 'VENDOR') {
      const v = db.vendors.find((x) => x.id === meta.relatedEntityId) || db.vendors[0];
      v.documents.unshift(doc);
    }
    return doc;
  },
  async getSignedDownloadUrl(id: string) {
    await delay(120);
    return {
      signedUrl: `#authorized-download-${id}`,
      expiresInSeconds: 300,
    };
  },
};

export const mockNotificationsApi = {
  async list() {
    await delay(90);
    return structuredClone(db.notifications);
  },
  async markRead(id: string) {
    await delay(60);
    const n = db.notifications.find((x) => x.id === id);
    if (!n) throw new ApiClientError({ code: 'NOT_FOUND', message: 'Notification not found', statusCode: 404 });
    n.isRead = true;
    return structuredClone(n);
  },
  async markAllRead() {
    await delay(80);
    let updated = 0;
    db.notifications.forEach((n) => {
      if (!n.isRead) {
        n.isRead = true;
        updated += 1;
      }
    });
    return { updated };
  },
  async getPreferences() {
    await delay(80);
    return structuredClone(db.notificationPrefs);
  },
  async updatePreferences(prefs: NotificationPreference[]) {
    await delay(120);
    db.notificationPrefs = structuredClone(prefs);
    return structuredClone(db.notificationPrefs);
  },
};

export const mockReportsApi = {
  async getDashboardStats(): Promise<DashboardStats> {
    await delay(100);
    return {
      totalUsers: db.users.length,
      totalVendors: db.vendors.length,
      pendingVendorApprovals: db.vendors.filter((v) => v.verificationStatus === 'PENDING_VERIFICATION').length,
      totalDepartments: db.departments.length,
      totalTenders: db.tenders.length,
      draftTenders: db.tenders.filter((t) => t.status === 'DRAFT').length,
      pendingApprovals: db.approvals.filter((a) => a.status === 'SUBMITTED_FOR_APPROVAL').length,
      publishedTenders: db.tenders.filter((t) => ['PUBLISHED', 'OPEN'].includes(t.status)).length,
      openTenders: db.tenders.filter((t) => t.status === 'OPEN').length,
      closingSoonTenders: db.tenders.filter(
        (t) => t.status === 'OPEN' && new Date(t.submissionDeadline).getTime() - Date.now() <= 5 * 86400000,
      ).length,
      closedTenders: db.tenders.filter((t) => t.status === 'CLOSED').length,
      underEvaluationTenders: db.tenders.filter((t) => t.status === 'UNDER_EVALUATION').length,
      pendingAwardApprovals: db.tenders.filter((t) => t.status === 'PENDING_AWARD_APPROVAL').length,
      awardedTenders: db.publicAwards.length,
      totalSubmittedBids: db.tenders.reduce((acc, t) => acc + (t.bidCount || 0), 0),
      pendingProcurementRequests: db.requests.filter((r) => ['SUBMITTED', 'UNDER_REVIEW', 'RESUBMITTED'].includes(r.status)).length,
      activeContracts: db.contracts.filter((c) => c.status === 'ACTIVE').length,
    };
  },
  async getReport(reportType: string, params?: ListQueryParams): Promise<PaginatedResponse<ReportSummaryRow>> {
    await delay(140);
    let rows: ReportSummaryRow[] = [];
    switch (reportType) {
      case 'tender-register':
        rows = db.tenders.map((t) => ({
          id: t.id,
          reference: t.referenceNumber,
          title: t.title,
          department: t.departmentName,
          category: t.categoryName,
          status: t.status,
          date: t.publicationDate,
          amount: t.estimatedBudget,
          metricValue: `${t.bidCount ?? 0} bids`,
          linkUrl: `/procurement/tenders/${t.id}`,
        }));
        break;
      case 'vendor-participation':
        rows = db.vendors.map((v) => ({
          id: v.id,
          reference: v.registrationNumber,
          title: v.legalName,
          department: v.city,
          category: v.businessCategories[0] || 'General',
          status: v.verificationStatus,
          date: v.createdAt,
          metricValue: `${v.activeBidsCount} active / ${v.awardedContractsCount} won`,
          linkUrl: '/admin/vendors',
        }));
        break;
      case 'bid-receipt-register':
        rows = db.openingEvents.flatMap((ev) =>
          ev.receiptReferences.map((r, idx) => ({
            id: `${ev.id}-${idx}`,
            reference: r.receiptNumber,
            title: `${ev.tenderReference} — ${ev.tenderTitle}`,
            department: ev.stage,
            category: r.envelopeStatus,
            status: 'RECEIVED_LOCKED',
            date: r.receivedAt,
            metricValue: r.vendorLabel,
          })),
        );
        break;
      case 'evaluation-summary':
        rows = db.evaluations.map((e) => ({
          id: e.id,
          reference: e.bidReference,
          title: e.vendorName,
          department: 'Evaluation Committee',
          category: e.stage,
          status: e.technicalPassed ? 'TECHNICALLY_QUALIFIED' : 'TECHNICALLY_DISQUALIFIED',
          date: e.updatedAt,
          metricValue: `Tech: ${e.technicalTotal ?? '—'}%`,
          linkUrl: '/committee/evaluations',
        }));
        break;
      case 'award-register':
        rows = db.publicAwards.map((a) => ({
          id: a.id,
          reference: a.awardReference,
          title: a.tenderTitle,
          department: a.departmentName,
          category: a.categoryName,
          status: a.isPublished ? 'AWARD_PUBLISHED' : 'APPROVED',
          date: a.awardDate,
          amount: a.awardAmount,
          metricValue: a.winningVendorName || 'Authorized Only',
          linkUrl: `/awards/${a.id}`,
        }));
        break;
      case 'contract-status':
        rows = db.contracts.map((c) => ({
          id: c.id,
          reference: c.contractNumber,
          title: c.tenderTitle,
          department: c.departmentName,
          category: c.vendorName,
          status: c.status,
          date: c.startDate,
          amount: c.contractAmount,
          metricValue: `${c.milestoneProgressPercent}% milestones`,
          linkUrl: `/contracts/${c.id}`,
        }));
        break;
      case 'audit-activity':
      default:
        rows = db.auditLogs.map((a) => ({
          id: a.id,
          reference: a.entityRef || a.entityId,
          title: `${a.action} — ${a.summary}`,
          department: a.actorRole,
          category: a.entityType,
          status: a.severity,
          date: a.timestamp,
          metricValue: a.actorName,
          linkUrl: '/admin/audit-logs',
        }));
        break;
    }
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.reference.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q),
      );
    }
    if (params?.status) rows = rows.filter((r) => r.status === params.status);
    return paginate(rows, params);
  },
  async listAuditLogs(params?: ListQueryParams) {
    await delay();
    let list = [...db.auditLogs];
    if (params?.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (a) =>
          a.actorName.toLowerCase().includes(q) ||
          a.action.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          (a.entityRef?.toLowerCase().includes(q) ?? false),
      );
    }
    if (params?.severity) list = list.filter((a) => a.severity === params.severity);
    if (params?.entityType) list = list.filter((a) => a.entityType === params.entityType);
    return paginate(list, params);
  },
  async exportReport(reportType: string, format: 'csv' | 'xlsx' | 'pdf') {
    await delay(180);
    return {
      downloadUrl: `#export-${reportType}.${format}`,
      fileName: `UTMS_${reportType}_${new Date().toISOString().slice(0, 10)}.${format}`,
    };
  },
};
