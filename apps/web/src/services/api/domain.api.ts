import type {
  ApiResponse,
  PaginatedResponse,
  ListQueryParams,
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
  ApprovalItem,
  PublicAwardNotice,
  Contract,
  ContractMilestone,
  DocumentItem,
  NotificationItem,
  NotificationPreference,
  AuditLogEntry,
  DashboardStats,
  ReportSummaryRow,
} from '@utms/shared-types';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';

export const realUsersApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<UserProfile>>(API_ENDPOINTS.users.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<UserProfile>>(API_ENDPOINTS.users.byId(id))).data.data,
  create: async (payload: Partial<UserProfile> & { password?: string }) =>
    (await apiClient.post<ApiResponse<UserProfile>>(API_ENDPOINTS.users.base, payload)).data.data,
  update: async (id: string, payload: Partial<UserProfile>) =>
    (await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.users.byId(id), payload)).data.data,
  updateRoles: async (id: string, roles: UserProfile['roles']) =>
    (await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.users.roles(id), { roles })).data.data,
  updateStatus: async (id: string, status: UserProfile['status'], reason?: string) =>
    (await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.users.status(id), { status, reason })).data.data,
  listRoles: async () =>
    (await apiClient.get<ApiResponse<RoleDefinition[]>>(API_ENDPOINTS.roles.base)).data.data,
  updateRole: async (id: string, payload: Partial<RoleDefinition>) =>
    (await apiClient.patch<ApiResponse<RoleDefinition>>(API_ENDPOINTS.roles.byId(id), payload)).data.data,
  createRole: async (payload: Partial<RoleDefinition>) =>
    (await apiClient.post<ApiResponse<RoleDefinition>>(API_ENDPOINTS.roles.base, payload)).data.data,
};

export const realDepartmentsApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<Department>>(API_ENDPOINTS.departments.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<Department>>(API_ENDPOINTS.departments.byId(id))).data.data,
  create: async (payload: Partial<Department>) =>
    (await apiClient.post<ApiResponse<Department>>(API_ENDPOINTS.departments.base, payload)).data.data,
  update: async (id: string, payload: Partial<Department>) =>
    (await apiClient.patch<ApiResponse<Department>>(API_ENDPOINTS.departments.byId(id), payload)).data.data,
  listCategories: async () =>
    (await apiClient.get<ApiResponse<TenderCategory[]>>(API_ENDPOINTS.categories.base)).data.data,
  createCategory: async (payload: Partial<TenderCategory>) =>
    (await apiClient.post<ApiResponse<TenderCategory>>(API_ENDPOINTS.categories.base, payload)).data.data,
  updateCategory: async (id: string, payload: Partial<TenderCategory>) =>
    (await apiClient.patch<ApiResponse<TenderCategory>>(API_ENDPOINTS.categories.byId(id), payload)).data.data,
  getSettings: async () =>
    (await apiClient.get<ApiResponse<SystemSettings>>(API_ENDPOINTS.settings.base)).data.data,
  updateSettings: async (payload: Partial<SystemSettings>) =>
    (await apiClient.patch<ApiResponse<SystemSettings>>(API_ENDPOINTS.settings.base, payload)).data.data,
};

export const realProcurementApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.byId(id))).data.data,
  create: async (payload: Partial<ProcurementRequest>) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.base, payload)).data.data,
  update: async (id: string, payload: Partial<ProcurementRequest>) =>
    (await apiClient.patch<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.byId(id), payload)).data.data,
  submit: async (id: string) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.submit(id))).data.data,
  approve: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.approve(id), { reason })).data.data,
  reject: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.reject(id), { reason })).data.data,
  requestChanges: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.requestChanges(id), { reason })).data.data,
  addComment: async (id: string, message: string) =>
    (await apiClient.post<ApiResponse<ProcurementRequest>>(API_ENDPOINTS.procurement.comments(id), { message })).data.data,
  convertToTender: async (id: string) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.procurement.convertToTender(id))).data.data,
};

export const realTendersApi = {
  listPublic: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<Tender>>(API_ENDPOINTS.tenders.publicBase, { params })).data,
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<Tender>>(API_ENDPOINTS.tenders.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<Tender>>(API_ENDPOINTS.tenders.byId(id))).data.data,
  create: async (payload: Partial<Tender>) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.base, payload)).data.data,
  update: async (id: string, payload: Partial<Tender>) =>
    (await apiClient.patch<ApiResponse<Tender>>(API_ENDPOINTS.tenders.byId(id), payload)).data.data,
  publish: async (id: string) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.publish(id))).data.data,
  amend: async (id: string, payload: { title: string; summary: string; reason: string }) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.amend(id), payload)).data.data,
  extendDeadline: async (id: string, payload: { newDeadline: string; reason: string }) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.extend(id), payload)).data.data,
  suspend: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.suspend(id), { reason })).data.data,
  cancel: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.cancel(id), { reason })).data.data,
  close: async (id: string) =>
    (await apiClient.post<ApiResponse<Tender>>(API_ENDPOINTS.tenders.close(id))).data.data,
  toggleSave: async (id: string) =>
    (await apiClient.post<ApiResponse<{ saved: boolean }>>(API_ENDPOINTS.tenders.saveToggle(id))).data.data,
};

export const realVendorsApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<VendorProfile>>(API_ENDPOINTS.vendors.base, { params })).data,
  getMyProfile: async () =>
    (await apiClient.get<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.me)).data.data,
  updateMyProfile: async (payload: Partial<VendorProfile>) =>
    (await apiClient.patch<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.me, payload)).data.data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.byId(id))).data.data,
  verify: async (id: string, notes: string) =>
    (await apiClient.post<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.verify(id), { notes })).data.data,
  reject: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.reject(id), { reason })).data.data,
  requestInfo: async (id: string, notes: string) =>
    (await apiClient.post<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.requestInfo(id), { notes })).data.data,
  suspend: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.suspend(id), { reason })).data.data,
  reinstate: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<VendorProfile>>(API_ENDPOINTS.vendors.reinstate(id), { reason })).data.data,
};

export const realBidsApi = {
  listMyBids: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<Bid>>(API_ENDPOINTS.bids.myBids, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<Bid>>(API_ENDPOINTS.bids.byId(id))).data.data,
  createDraft: async (tenderId: string, payload: { eligibilityConfirmed: boolean; declarationsAccepted: boolean }) =>
    (await apiClient.post<ApiResponse<Bid>>(API_ENDPOINTS.bids.createForTender(tenderId), payload)).data.data,
  saveDraft: async (id: string, payload: Partial<Bid>) =>
    (await apiClient.patch<ApiResponse<Bid>>(API_ENDPOINTS.bids.draft(id), payload)).data.data,
  submit: async (id: string) =>
    (await apiClient.post<ApiResponse<{ bid: Bid; receipt: BidSubmissionReceipt }>>(API_ENDPOINTS.bids.submit(id))).data.data,
  withdraw: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<Bid>>(API_ENDPOINTS.bids.withdraw(id), { reason })).data.data,
};

export const realEvaluationApi = {
  listOpeningEvents: async (tenderId: string) =>
    (await apiClient.get<ApiResponse<OpeningEvent[]>>(API_ENDPOINTS.tenders.openingEvents(tenderId))).data.data,
  recordOpeningEvent: async (eventId: string, payload: Partial<OpeningEvent>) =>
    (await apiClient.post<ApiResponse<OpeningEvent>>(API_ENDPOINTS.evaluation.openingRecord(eventId), payload)).data.data,
  listConflicts: async () =>
    (await apiClient.get<ApiResponse<ConflictDeclaration[]>>(API_ENDPOINTS.evaluation.conflicts)).data.data,
  submitConflict: async (payload: { tenderId: string; hasConflict: boolean; details?: string }) =>
    (await apiClient.post<ApiResponse<ConflictDeclaration>>(API_ENDPOINTS.evaluation.conflicts, payload)).data.data,
  listEvaluationsForTender: async (tenderId: string) =>
    (await apiClient.get<ApiResponse<BidEvaluationRecord[]>>(API_ENDPOINTS.evaluation.byTender(tenderId))).data.data,
  saveScore: async (bidId: string, payload: Partial<BidEvaluationRecord>) =>
    (await apiClient.post<ApiResponse<BidEvaluationRecord>>(API_ENDPOINTS.bids.evaluations(bidId), payload)).data.data,
  finalizeEvaluation: async (evalId: string) =>
    (await apiClient.post<ApiResponse<BidEvaluationRecord>>(API_ENDPOINTS.evaluation.finalize(evalId))).data.data,
  submitRecommendation: async (tenderId: string, payload: Partial<EvaluationRecommendation>) =>
    (await apiClient.post<ApiResponse<EvaluationRecommendation>>(API_ENDPOINTS.tenders.recommendation(tenderId), payload)).data.data,
};

export const realApprovalsApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<ApprovalItem>>(API_ENDPOINTS.approvals.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<ApprovalItem>>(API_ENDPOINTS.approvals.byId(id))).data.data,
  approve: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ApprovalItem>>(API_ENDPOINTS.approvals.approve(id), { reason })).data.data,
  reject: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ApprovalItem>>(API_ENDPOINTS.approvals.reject(id), { reason })).data.data,
  returnForRevision: async (id: string, reason: string) =>
    (await apiClient.post<ApiResponse<ApprovalItem>>(API_ENDPOINTS.approvals.returnForRevision(id), { reason })).data.data,
  createAward: async (tenderId: string, payload: Partial<PublicAwardNotice>) =>
    (await apiClient.post<ApiResponse<PublicAwardNotice>>(API_ENDPOINTS.tenders.award(tenderId), payload)).data.data,
  listPublicAwards: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<PublicAwardNotice>>(API_ENDPOINTS.approvals.publicAwards, { params })).data,
  getPublicAwardById: async (id: string) =>
    (await apiClient.get<ApiResponse<PublicAwardNotice>>(API_ENDPOINTS.approvals.publicAwardById(id))).data.data,
};

export const realContractsApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<Contract>>(API_ENDPOINTS.contracts.base, { params })).data,
  getById: async (id: string) =>
    (await apiClient.get<ApiResponse<Contract>>(API_ENDPOINTS.contracts.byId(id))).data.data,
  create: async (payload: Partial<Contract>) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.base, payload)).data.data,
  addMilestone: async (contractId: string, payload: Partial<ContractMilestone>) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.milestones(contractId), payload)).data.data,
  acceptMilestone: async (contractId: string, milestoneId: string, notes: string) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.milestoneAccept(contractId, milestoneId), { notes })).data.data,
  recordVariation: async (contractId: string, payload: { type: 'EXTENSION' | 'SCOPE_VARIATION' | 'DISPUTE' | 'TERMINATION'; summary: string; reason: string }) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.variations(contractId), payload)).data.data,
  submitPerformanceReview: async (contractId: string, payload: { qualityRating: number; timelinessRating: number; complianceRating: number; comments: string }) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.performance(contractId), payload)).data.data,
  complete: async (contractId: string, reason: string) =>
    (await apiClient.post<ApiResponse<Contract>>(API_ENDPOINTS.contracts.complete(contractId), { reason })).data.data,
};

export const realDocumentsApi = {
  list: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<DocumentItem>>(API_ENDPOINTS.documents.base, { params })).data,
  uploadFile: async (
    file: File,
    meta: { relatedEntityType: DocumentItem['relatedEntityType']; relatedEntityId: string; documentType: string; accessScope: DocumentItem['accessScope'] },
    onProgress?: (pct: number) => void,
  ) => {
    const intent = (
      await apiClient.post<ApiResponse<{ uploadUrl: string; documentId: string; storageKey: string }>>(
        API_ENDPOINTS.documents.uploadIntent,
        { fileName: file.name, mimeType: file.type, sizeBytes: file.size, ...meta },
      )
    ).data.data;

    await apiClient.put(intent.uploadUrl, file, {
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      onUploadProgress: (evt) => {
        if (evt.total && onProgress) onProgress(Math.round((evt.loaded / evt.total) * 90));
      },
    });

    const completed = (
      await apiClient.post<ApiResponse<DocumentItem>>(API_ENDPOINTS.documents.complete, {
        documentId: intent.documentId,
      })
    ).data.data;
    onProgress?.(100);
    return completed;
  },
  getSignedDownloadUrl: async (id: string) =>
    (await apiClient.get<ApiResponse<{ signedUrl: string; expiresInSeconds: number }>>(API_ENDPOINTS.documents.download(id))).data.data,
};

export const realNotificationsApi = {
  list: async () =>
    (await apiClient.get<ApiResponse<NotificationItem[]>>(API_ENDPOINTS.notifications.base)).data.data,
  markRead: async (id: string) =>
    (await apiClient.patch<ApiResponse<NotificationItem>>(API_ENDPOINTS.notifications.markRead(id))).data.data,
  markAllRead: async () =>
    (await apiClient.post<ApiResponse<{ updated: number }>>(API_ENDPOINTS.notifications.markAllRead)).data.data,
  getPreferences: async () =>
    (await apiClient.get<ApiResponse<NotificationPreference[]>>(API_ENDPOINTS.notifications.preferences)).data.data,
  updatePreferences: async (prefs: NotificationPreference[]) =>
    (await apiClient.patch<ApiResponse<NotificationPreference[]>>(API_ENDPOINTS.notifications.preferences, { preferences: prefs })).data.data,
};

export const realReportsApi = {
  getDashboardStats: async () =>
    (await apiClient.get<ApiResponse<DashboardStats>>(API_ENDPOINTS.reports.dashboardStats)).data.data,
  getReport: async (reportType: string, params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<ReportSummaryRow>>(`/reports/${reportType}`, { params })).data,
  listAuditLogs: async (params?: ListQueryParams) =>
    (await apiClient.get<PaginatedResponse<AuditLogEntry>>(API_ENDPOINTS.reports.auditLogs, { params })).data,
  exportReport: async (reportType: string, format: 'csv' | 'xlsx' | 'pdf', params?: ListQueryParams) =>
    (await apiClient.get<ApiResponse<{ downloadUrl: string; fileName: string }>>(
      API_ENDPOINTS.reports.exportReport(reportType),
      { params: { ...params, format } },
    )).data.data,
};
