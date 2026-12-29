// ============================================================================
// University Tender Management System — Shared Contract Types
// Shared between Developer A (Frontend) and Developer B (NestJS Backend)
// ============================================================================

export type RoleCode =
  | 'VENDOR'
  | 'DEPARTMENT_REP'
  | 'PROCUREMENT_OFFICER'
  | 'COMMITTEE_MEMBER'
  | 'APPROVER'
  | 'SUPER_ADMIN';

export type PermissionCode =
  | 'users:read'
  | 'users:manage'
  | 'roles:read'
  | 'roles:manage'
  | 'departments:read'
  | 'departments:manage'
  | 'categories:read'
  | 'categories:manage'
  | 'settings:read'
  | 'settings:manage'
  | 'audit:read'
  | 'requests:read'
  | 'requests:create'
  | 'requests:review'
  | 'requests:convert'
  | 'tenders:read'
  | 'tenders:create'
  | 'tenders:publish'
  | 'tenders:administer'
  | 'vendors:read'
  | 'vendors:verify'
  | 'vendors:profile'
  | 'bids:submit'
  | 'bids:read_own'
  | 'bids:open'
  | 'evaluations:declare_coi'
  | 'evaluations:score_technical'
  | 'evaluations:score_financial'
  | 'evaluations:recommend'
  | 'approvals:review'
  | 'approvals:decide'
  | 'awards:create'
  | 'awards:publish'
  | 'contracts:read'
  | 'contracts:manage'
  | 'reports:read'
  | 'reports:export'
  | 'documents:read'
  | 'documents:upload'
  | 'notifications:read';

export type UserAccountStatus =
  | 'ACTIVE'
  | 'PENDING_APPROVAL'
  | 'PENDING_EMAIL_VERIFICATION'
  | 'INACTIVE'
  | 'SUSPENDED';

export type ProcurementRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'RESUBMITTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CONVERTED_TO_TENDER';

export type TenderStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'OPEN'
  | 'CLOSED'
  | 'OPENING'
  | 'UNDER_EVALUATION'
  | 'PENDING_AWARD_APPROVAL'
  | 'AWARDED'
  | 'CONTRACT_ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'SUSPENDED';

export type BidStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'RECEIVED_LOCKED'
  | 'OPENED'
  | 'UNDER_TECHNICAL_EVALUATION'
  | 'TECHNICALLY_QUALIFIED'
  | 'TECHNICALLY_DISQUALIFIED'
  | 'FINANCIAL_EVALUATION'
  | 'ACCEPTED'
  | 'UNSUCCESSFUL'
  | 'WITHDRAWN'
  | 'REJECTED';

export type ApprovalStatus =
  | 'RECOMMENDATION_PREPARED'
  | 'SUBMITTED_FOR_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'RETURNED_FOR_REVISION'
  | 'AWARD_PUBLISHED';

export type VendorVerificationStatus =
  | 'PENDING_VERIFICATION'
  | 'INFO_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export type ContractStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'VARIATION_PENDING'
  | 'DISPUTED'
  | 'TERMINATED'
  | 'COMPLETED';

export type EvaluationMethod =
  | 'LOWEST_EVALUATED_PRICE'
  | 'QUALITY_AND_COST_BASED'
  | 'TECHNICAL_COMPLIANCE_LOWEST_PRICE'
  | 'TWO_ENVELOPE_WEIGHTED';

export type ProcurementType =
  | 'OPEN_COMPETITIVE'
  | 'RESTRICTED_TENDER'
  | 'REQUEST_FOR_PROPOSAL'
  | 'REQUEST_FOR_QUOTATION'
  | 'FRAMEWORK_AGREEMENT';

export type AuditSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export type DocumentAccessScope =
  | 'PUBLIC'
  | 'AUTHENTICATED'
  | 'VENDOR_PRIVATE'
  | 'INTERNAL_PROCUREMENT'
  | 'COMMITTEE_CONFIDENTIAL';

// --- Standard API Envelopes (PDF Section 10) ---
export interface ApiMeta {
  requestId: string;
  timestamp?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiMeta;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
  meta?: ApiMeta;
}

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  departmentId?: string;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  severity?: AuditSeverity;
  [key: string]: string | number | boolean | undefined;
}

// --- Identity & Access ---
export interface UserProfile {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string;
  jobTitle?: string;
  avatarUrl?: string;
  roles: RoleCode[];
  permissions: PermissionCode[];
  status: UserAccountStatus;
  emailVerified: boolean;
  departmentId?: string;
  departmentName?: string;
  vendorId?: string;
  vendorName?: string;
  committeeIds?: string[];
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: string;
}

export interface AuthSession {
  user: UserProfile;
  tokens: AuthTokens;
}

export interface RoleDefinition {
  id: string;
  code: RoleCode | string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: PermissionCode[];
  userCount: number;
  updatedAt: string;
}

// --- Organization ---
export interface Department {
  id: string;
  code: string;
  name: string;
  faculty?: string;
  headName: string;
  contactEmail: string;
  contactPhone?: string;
  representativeIds: string[];
  representativeNames: string[];
  annualBudgetAllocated?: string; // Decimal string
  currency: string;
  activeRequestsCount: number;
  activeTendersCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TenderCategory {
  id: string;
  code: string;
  name: string;
  description: string;
  isActive: boolean;
  tenderCount: number;
  updatedAt: string;
}

// --- Documents ---
export interface DocumentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  documentType: string;
  version: number;
  accessScope: DocumentAccessScope;
  relatedEntityType: 'TENDER' | 'PROCUREMENT_REQUEST' | 'BID' | 'VENDOR' | 'CONTRACT' | 'AWARD' | 'EVALUATION';
  relatedEntityId: string;
  relatedEntityRef?: string;
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
  expiryDate?: string;
  verificationStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewerNotes?: string;
  scanStatus?: 'CLEAN' | 'PENDING' | 'QUARANTINED';
}

// --- Procurement Requests ---
export interface ProcurementRequestItem {
  id: string;
  name: string;
  specification: string;
  quantity: number;
  unit: string;
  estimatedUnitCost: string; // Decimal string
}

export interface ProcurementRequestComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: RoleCode;
  message: string;
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  status: string;
  title: string;
  description?: string;
  actorName: string;
  actorRole?: string;
  reason?: string;
  timestamp: string;
}

export interface ProcurementRequest {
  id: string;
  referenceNumber: string;
  departmentId: string;
  departmentName: string;
  requesterId: string;
  requesterName: string;
  title: string;
  justification: string;
  description: string;
  specifications: string;
  quantity: number;
  unit: string;
  estimatedBudget: string; // Decimal string
  currency: string;
  requiredByDate: string;
  categoryId?: string;
  categoryName?: string;
  status: ProcurementRequestStatus;
  allowedTransitions: ProcurementRequestStatus[];
  convertedTenderId?: string;
  convertedTenderRef?: string;
  items: ProcurementRequestItem[];
  attachments: DocumentItem[];
  comments: ProcurementRequestComment[];
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

// --- Tenders ---
export interface TenderLineItem {
  id: string;
  itemNumber: string;
  description: string;
  specification: string;
  quantity: number;
  unit: string;
}

export interface TenderCriterion {
  id: string;
  name: string;
  description: string;
  category: 'TECHNICAL' | 'FINANCIAL';
  weightPercent: number;
  maxScore: number;
  passThreshold?: number;
  scoringGuidance?: string;
}

export interface TenderAmendment {
  id: string;
  amendmentNumber: number;
  title: string;
  summary: string;
  reason: string;
  previousDeadline?: string;
  newDeadline?: string;
  publishedByName: string;
  publishedAt: string;
}

export interface TenderClarification {
  id: string;
  question: string;
  answer: string;
  publishedAt: string;
  isPublic: boolean;
}

export interface TenderEligibilityResult {
  isEligible: boolean;
  reasons: string[];
  checkedAt: string;
}

export interface Tender {
  id: string;
  referenceNumber: string;
  title: string;
  description: string;
  scopeOfWork: string;
  technicalSpecifications: string;
  departmentId: string;
  departmentName: string;
  categoryId: string;
  categoryName: string;
  procurementType: ProcurementType;
  evaluationMethod: EvaluationMethod;
  twoEnvelopeEnabled: boolean;
  estimatedBudget?: string; // Decimal string; may be omitted publicly per policy
  currency: string;
  status: TenderStatus;
  allowedTransitions: TenderStatus[];
  publicationDate: string;
  clarificationDeadline: string;
  submissionDeadline: string;
  openingSchedule?: string;
  validityPeriodDays: number;
  submissionInstructions: string;
  eligibilityRequirements: string[];
  requiredDocuments: {
    code: string;
    label: string;
    required: boolean;
    envelope: 'TECHNICAL' | 'FINANCIAL' | 'GENERAL';
  }[];
  lineItems: TenderLineItem[];
  evaluationCriteria: TenderCriterion[];
  publicDocuments: DocumentItem[];
  amendments: TenderAmendment[];
  clarifications: TenderClarification[];
  timeline: TimelineEvent[];
  sourceRequestId?: string;
  sourceRequestRef?: string;
  bidCount?: number; // Never exposes competitor details
  vendorEligibility?: TenderEligibilityResult;
  isSavedByVendor?: boolean;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

// --- Vendors ---
export interface VendorProfile {
  id: string;
  userId: string;
  legalName: string;
  registrationNumber: string;
  taxId: string;
  incorporationDate?: string;
  addressLine1: string;
  city: string;
  country: string;
  postalCode?: string;
  website?: string;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactPhone: string;
  businessCategories: string[];
  summary?: string;
  verificationStatus: VendorVerificationStatus;
  reviewerNotes?: string;
  verifiedAt?: string;
  documents: DocumentItem[];
  activeBidsCount: number;
  awardedContractsCount: number;
  performanceRating?: number;
  createdAt: string;
  updatedAt: string;
}

// --- Bids ---
export interface BidTechnicalResponse {
  criterionId: string;
  criterionName: string;
  responseText: string;
  complianceStatus: 'COMPLIANT' | 'PARTIAL' | 'NON_COMPLIANT';
}

export interface BidFinancialLine {
  lineItemId: string;
  itemNumber: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: string; // Decimal string
  taxRatePercent: string; // Decimal string
  lineTotal: string; // Authoritative backend decimal string
}

export interface BidSubmissionReceipt {
  receiptNumber: string;
  bidId: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  vendorName: string;
  submittedAt: string; // Authoritative server timestamp ISO 8601
  checksumHash: string;
  status: string;
}

export interface Bid {
  id: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  tenderDeadline: string;
  twoEnvelopeEnabled: boolean;
  vendorId: string;
  vendorName: string;
  status: BidStatus;
  version: number;
  eligibilityConfirmed: boolean;
  declarationsAccepted: boolean;
  technicalProposalSummary: string;
  technicalResponses: BidTechnicalResponse[];
  // Financial fields are omitted by backend unless authorized (submitting vendor or post-financial-opening)
  financialProposalVisible: boolean;
  financialLines?: BidFinancialLine[];
  subtotalAmount?: string;
  taxAmount?: string;
  totalAmount?: string;
  currency: string;
  deliveryTimeDays?: number;
  commercialTerms?: string;
  documents: DocumentItem[];
  receipt?: BidSubmissionReceipt;
  canWithdraw: boolean;
  submittedAt?: string;
  updatedAt: string;
  createdAt: string;
}

// --- Opening & Evaluation ---
export interface OpeningEvent {
  id: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  stage: 'TECHNICAL' | 'FINANCIAL' | 'COMBINED';
  scheduledAt: string;
  openedAt?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED';
  attendees: { name: string; role: string; present: boolean }[];
  receiptReferences: { receiptNumber: string; vendorLabel: string; receivedAt: string; envelopeStatus: string }[];
  minutes?: string;
  recordedByName?: string;
}

export interface ConflictDeclaration {
  id: string;
  tenderId: string;
  tenderReference: string;
  committeeMemberId: string;
  committeeMemberName: string;
  hasConflict: boolean;
  details?: string;
  declaredAt: string;
}

export interface CriterionScoreInput {
  criterionId: string;
  criterionName: string;
  maxScore: number;
  weightPercent: number;
  passThreshold?: number;
  score: number;
  compliance: 'PASS' | 'FAIL' | 'CONDITIONAL';
  comment: string;
}

export interface BidEvaluationRecord {
  id: string;
  tenderId: string;
  bidId: string;
  bidReference: string;
  vendorName: string;
  evaluatorId: string;
  evaluatorName: string;
  stage: 'TECHNICAL' | 'FINANCIAL';
  scores: CriterionScoreInput[];
  technicalTotal?: string; // Backend calculated
  technicalPassed?: boolean;
  financialTotal?: string; // Only after authorized financial opening
  combinedWeightedScore?: string; // Backend calculated
  overallComment: string;
  isFinalized: boolean;
  finalizedAt?: string;
  updatedAt: string;
}

export interface EvaluationRecommendation {
  id: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  recommendedBidId: string;
  recommendedVendorId: string;
  recommendedVendorName: string;
  recommendedAmount: string;
  currency: string;
  rationale: string;
  committeeChairName: string;
  status: ApprovalStatus;
  attachments: DocumentItem[];
  submittedAt: string;
  locked: boolean;
}

// --- Approvals & Awards ---
export interface ApprovalDecisionRecord {
  id: string;
  approverId: string;
  approverName: string;
  approverTitle: string;
  decision: 'APPROVED' | 'REJECTED' | 'RETURNED_FOR_REVISION';
  reason: string;
  decidedAt: string;
}

export interface ApprovalItem {
  id: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  departmentName: string;
  estimatedBudget: string;
  recommendedVendorId: string;
  recommendedVendorName: string;
  recommendedAmount: string;
  currency: string;
  recommendationRationale: string;
  evaluationSummary: string;
  status: ApprovalStatus;
  decisions: ApprovalDecisionRecord[];
  supportingDocuments: DocumentItem[];
  submittedAt: string;
  updatedAt: string;
}

export interface PublicAwardNotice {
  id: string;
  awardReference: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  departmentName: string;
  categoryName: string;
  winningVendorName?: string; // Only if authorized for publication
  awardAmount?: string; // Only if policy permits
  currency: string;
  awardDate: string;
  rationaleSummary: string;
  conditions?: string;
  isPublished: boolean;
  publishedAt?: string;
  contractCreated: boolean;
}

// --- Contracts ---
export interface ContractMilestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  deliverableStatus: 'PENDING' | 'SUBMITTED' | 'ACCEPTED' | 'REVISION_REQUESTED';
  acceptedAt?: string;
  acceptedByName?: string;
  paymentTrackingAmount?: string; // Tracking info only, no payment processing
  notes?: string;
}

export interface ContractVariation {
  id: string;
  type: 'EXTENSION' | 'SCOPE_VARIATION' | 'DISPUTE' | 'TERMINATION';
  summary: string;
  reason: string;
  recordedByName: string;
  recordedAt: string;
}

export interface VendorPerformanceReview {
  id: string;
  qualityRating: number; // 1-5
  timelinessRating: number; // 1-5
  complianceRating: number; // 1-5
  overallScore: number;
  comments: string;
  reviewedByName: string;
  reviewedAt: string;
}

export interface Contract {
  id: string;
  contractNumber: string;
  tenderId: string;
  tenderReference: string;
  tenderTitle: string;
  awardId: string;
  vendorId: string;
  vendorName: string;
  departmentId: string;
  departmentName: string;
  contractAmount: string;
  currency: string;
  startDate: string;
  endDate: string;
  status: ContractStatus;
  termsSummary: string;
  milestoneProgressPercent: number;
  milestones: ContractMilestone[];
  documents: DocumentItem[];
  variations: ContractVariation[];
  performanceReview?: VendorPerformanceReview;
  createdAt: string;
  updatedAt: string;
}

// --- Notifications ---
export type NotificationEventType =
  | 'REGISTRATION'
  | 'VENDOR_VERIFICATION'
  | 'TENDER_PUBLISHED'
  | 'TENDER_AMENDED'
  | 'DEADLINE_REMINDER'
  | 'BID_RECEIPT'
  | 'EVALUATION_OUTCOME'
  | 'AWARD_NOTICE'
  | 'CONTRACT_UPDATE'
  | 'SYSTEM_ANNOUNCEMENT';

export interface NotificationItem {
  id: string;
  eventType: NotificationEventType;
  title: string;
  message: string;
  isRead: boolean;
  linkUrl?: string;
  relatedEntityRef?: string;
  createdAt: string;
}

export interface NotificationPreference {
  eventType: NotificationEventType;
  label: string;
  inApp: boolean;
  email: boolean;
  push: boolean;
}

// --- Audit Logs & System Settings ---
export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  entityRef?: string;
  severity: AuditSeverity;
  ipAddress?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface SystemSettings {
  referenceNumberFormat: string;
  timezone: string;
  maxUploadSizeMb: number;
  allowedFileTypes: string[];
  requireTenderApprovalBeforePublish: boolean;
  allowBidWithdrawalBeforeDeadline: boolean;
  twoEnvelopeDefault: boolean;
  publicAwardAmountsVisible: boolean;
  publicClarificationsEnabled: boolean;
  universityName: string;
  procurementOfficeEmail: string;
  supportPhone: string;
  notificationTemplates: {
    id: string;
    name: string;
    eventType: NotificationEventType;
    subject: string;
    enabled: boolean;
  }[];
  updatedAt: string;
}

// --- Reports & Dashboard KPIs ---
export interface DashboardStats {
  totalUsers: number;
  totalVendors: number;
  pendingVendorApprovals: number;
  totalDepartments: number;
  totalTenders: number;
  draftTenders: number;
  pendingApprovals: number;
  publishedTenders: number;
  openTenders: number;
  closingSoonTenders: number;
  closedTenders: number;
  underEvaluationTenders: number;
  pendingAwardApprovals: number;
  awardedTenders: number;
  totalSubmittedBids: number;
  pendingProcurementRequests: number;
  activeContracts: number;
}

export interface ReportSummaryRow {
  id: string;
  reference: string;
  title: string;
  department: string;
  category: string;
  status: string;
  date: string;
  amount?: string;
  metricValue?: string | number;
  linkUrl?: string;
}
