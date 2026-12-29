import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider, PageSkeleton, useToast } from '@/components/ui';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/auth/RouteGuards';
import { initializeCapacitorBridge } from '@/services/native/capacitor';

// Code-split route chunks for optimal performance
const LandingPage = lazy(() => import('@/features/public/LandingPage').then((m) => ({ default: m.LandingPage })));
const TenderListingPage = lazy(() => import('@/features/public/TenderListingPage').then((m) => ({ default: m.TenderListingPage })));
const TenderDetailsPage = lazy(() => import('@/features/public/TenderDetailsPage').then((m) => ({ default: m.TenderDetailsPage })));
const PublicAwardsPage = lazy(() => import('@/features/public/PublicAwardsPage').then((m) => ({ default: m.PublicAwardsPage })));
const AwardDetailsPage = lazy(() => import('@/features/public/PublicAwardsPage').then((m) => ({ default: m.AwardDetailsPage })));

const LoginPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.LoginPage })));
const VendorRegisterPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.VendorRegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage })));
const EmailVerificationPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.EmailVerificationPage })));
const AccountPendingPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.AccountPendingPage })));
const AccountSuspendedPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.AccountSuspendedPage })));
const SessionExpiredPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.SessionExpiredPage })));
const AccessDeniedPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.AccessDeniedPage })));
const NotFoundPage = lazy(() => import('@/features/auth/AuthPages').then((m) => ({ default: m.NotFoundPage })));

const ProfileSettingsPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.ProfileSettingsPage })));
const NotificationsCenterPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.NotificationsCenterPage })));
const DocumentsCenterPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.DocumentsCenterPage })));
const HelpFaqPage = lazy(() => import('@/features/account/AccountPages').then((m) => ({ default: m.HelpFaqPage })));

const DepartmentDashboardPage = lazy(() => import('@/features/department/DepartmentPages').then((m) => ({ default: m.DepartmentDashboardPage })));
const CreateProcurementRequestPage = lazy(() => import('@/features/department/DepartmentPages').then((m) => ({ default: m.CreateProcurementRequestPage })));
const MyRequestsPage = lazy(() => import('@/features/department/DepartmentPages').then((m) => ({ default: m.MyRequestsPage })));
const RequestDetailPage = lazy(() => import('@/features/department/DepartmentPages').then((m) => ({ default: m.RequestDetailPage })));

const ProcurementDashboardPage = lazy(() => import('@/features/procurement/ProcurementPages').then((m) => ({ default: m.ProcurementDashboardPage })));
const ProcurementTendersListPage = lazy(() => import('@/features/procurement/ProcurementPages').then((m) => ({ default: m.ProcurementTendersListPage })));
const ProcurementTenderDetailPage = lazy(() => import('@/features/procurement/ProcurementPages').then((m) => ({ default: m.ProcurementTenderDetailPage })));
const TenderWizardPage = lazy(() => import('@/features/procurement/TenderWizardPage').then((m) => ({ default: m.TenderWizardPage })));

const VendorDashboardPage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorDashboardPage })));
const VendorCompanyProfilePage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorCompanyProfilePage })));
const VendorVerificationDocsPage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorVerificationDocsPage })));
const VendorBrowseTendersPage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorBrowseTendersPage })));
const VendorMyBidsPage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorMyBidsPage })));
const VendorBidDetailPage = lazy(() => import('@/features/vendor/VendorPages').then((m) => ({ default: m.VendorBidDetailPage })));
const BidWorkspacePage = lazy(() => import('@/features/vendor/BidWorkspacePage').then((m) => ({ default: m.BidWorkspacePage })));

const CommitteeDashboardPage = lazy(() => import('@/features/committee/CommitteePages').then((m) => ({ default: m.CommitteeDashboardPage })));
const CommitteeAssignedTendersPage = lazy(() => import('@/features/committee/CommitteePages').then((m) => ({ default: m.CommitteeAssignedTendersPage })));
const ConflictDeclarationPage = lazy(() => import('@/features/committee/CommitteePages').then((m) => ({ default: m.ConflictDeclarationPage })));
const BidOpeningRecordsPage = lazy(() => import('@/features/committee/CommitteePages').then((m) => ({ default: m.BidOpeningRecordsPage })));
const EvaluationScoringWorkspacePage = lazy(() => import('@/features/committee/CommitteePages').then((m) => ({ default: m.EvaluationScoringWorkspacePage })));

const ApproverDashboardPage = lazy(() => import('@/features/approver/ApproverPages').then((m) => ({ default: m.ApproverDashboardPage })));
const ApprovalsQueuePage = lazy(() => import('@/features/approver/ApproverPages').then((m) => ({ default: m.ApprovalsQueuePage })));
const ApprovalReviewDetailPage = lazy(() => import('@/features/approver/ApproverPages').then((m) => ({ default: m.ApprovalReviewDetailPage })));
const AwardsManagementPage = lazy(() => import('@/features/approver/ApproverPages').then((m) => ({ default: m.AwardsManagementPage })));

const ContractsListPage = lazy(() => import('@/features/contracts/ContractsPages').then((m) => ({ default: m.ContractsListPage })));
const ContractDetailPage = lazy(() => import('@/features/contracts/ContractsPages').then((m) => ({ default: m.ContractDetailPage })));

const AdminDashboardPage = lazy(() => import('@/features/admin/AdminPages').then((m) => ({ default: m.AdminDashboardPage })));
const AdminUsersPage = lazy(() => import('@/features/admin/AdminPages').then((m) => ({ default: m.AdminUsersPage })));
const AdminVendorsPage = lazy(() => import('@/features/admin/AdminPages').then((m) => ({ default: m.AdminVendorsPage })));
const AdminRolesPage = lazy(() => import('@/features/admin/AdminGovernancePages').then((m) => ({ default: m.AdminRolesPage })));
const AdminDepartmentsPage = lazy(() => import('@/features/admin/AdminGovernancePages').then((m) => ({ default: m.AdminDepartmentsPage })));
const AdminCategoriesPage = lazy(() => import('@/features/admin/AdminGovernancePages').then((m) => ({ default: m.AdminCategoriesPage })));
const AdminSettingsPage = lazy(() => import('@/features/admin/AdminGovernancePages').then((m) => ({ default: m.AdminSettingsPage })));
const AdminAuditLogsPage = lazy(() => import('@/features/admin/AdminGovernancePages').then((m) => ({ default: m.AdminAuditLogsPage })));

const ReportsAnalyticsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsAnalyticsPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function CapacitorDeepLinkBridge() {
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void initializeCapacitorBridge({
      onDeepLink: (path) => navigate(path),
      onPushReceived: (title, body) => toast({ tone: 'info', title, description: body }),
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup?.();
  }, [navigate, toast]);

  return null;
}

export function AppRoutes() {
  return (
    <>
      <CapacitorDeepLinkBridge />
      <Suspense fallback={<div className="p-8 max-w-6xl mx-auto"><PageSkeleton /></div>}>
        <Routes>
          {/* Public Portal */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/tenders" element={<TenderListingPage />} />
            <Route path="/tenders/:id" element={<TenderDetailsPage />} />
            <Route path="/awards" element={<PublicAwardsPage />} />
            <Route path="/awards/:id" element={<AwardDetailsPage />} />
            <Route path="/public-help" element={<HelpFaqPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<VendorRegisterPage />} />
            <Route path="/verify-email" element={<EmailVerificationPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/account-pending" element={<AccountPendingPage />} />
            <Route path="/account-suspended" element={<AccountSuspendedPage />} />
            <Route path="/session-expired" element={<SessionExpiredPage />} />
            <Route path="/access-denied" element={<AccessDeniedPage />} />
          </Route>

          {/* Authenticated Role Workspaces */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Shared Account */}
            <Route path="/profile" element={<ProfileSettingsPage />} />
            <Route path="/notifications" element={<NotificationsCenterPage />} />
            <Route path="/documents" element={<DocumentsCenterPage />} />
            <Route path="/help" element={<HelpFaqPage />} />

            {/* Super Admin */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/admin/roles" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminRolesPage /></ProtectedRoute>} />
            <Route path="/admin/departments" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminDepartmentsPage /></ProtectedRoute>} />
            <Route path="/admin/vendors" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'PROCUREMENT_OFFICER']}><AdminVendorsPage /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminCategoriesPage /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminSettingsPage /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><AdminAuditLogsPage /></ProtectedRoute>} />

            {/* Procurement Officer */}
            <Route path="/procurement" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><ProcurementDashboardPage /></ProtectedRoute>} />
            <Route path="/procurement/requests" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><MyRequestsPage mode="procurement" /></ProtectedRoute>} />
            <Route path="/procurement/requests/:id" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><RequestDetailPage /></ProtectedRoute>} />
            <Route path="/procurement/tenders" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><ProcurementTendersListPage /></ProtectedRoute>} />
            <Route path="/procurement/tenders/new" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><TenderWizardPage /></ProtectedRoute>} />
            <Route path="/procurement/tenders/:id" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><ProcurementTenderDetailPage /></ProtectedRoute>} />
            <Route path="/procurement/tenders/:id/edit" element={<ProtectedRoute allowedRoles={['PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><TenderWizardPage /></ProtectedRoute>} />

            {/* Department Representative */}
            <Route path="/department" element={<ProtectedRoute allowedRoles={['DEPARTMENT_REP', 'SUPER_ADMIN']}><DepartmentDashboardPage /></ProtectedRoute>} />
            <Route path="/department/requests" element={<ProtectedRoute allowedRoles={['DEPARTMENT_REP', 'SUPER_ADMIN']}><MyRequestsPage mode="department" /></ProtectedRoute>} />
            <Route path="/department/requests/new" element={<ProtectedRoute allowedRoles={['DEPARTMENT_REP', 'SUPER_ADMIN']}><CreateProcurementRequestPage /></ProtectedRoute>} />
            <Route path="/department/requests/:id" element={<ProtectedRoute allowedRoles={['DEPARTMENT_REP', 'SUPER_ADMIN', 'PROCUREMENT_OFFICER']}><RequestDetailPage /></ProtectedRoute>} />

            {/* Vendor / Supplier */}
            <Route path="/vendor" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorDashboardPage /></ProtectedRoute>} />
            <Route path="/vendor/profile" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorCompanyProfilePage /></ProtectedRoute>} />
            <Route path="/vendor/verification" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorVerificationDocsPage /></ProtectedRoute>} />
            <Route path="/vendor/tenders" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorBrowseTendersPage /></ProtectedRoute>} />
            <Route path="/vendor/bids" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorMyBidsPage /></ProtectedRoute>} />
            <Route path="/vendor/bids/:id" element={<ProtectedRoute allowedRoles={['VENDOR']}><VendorBidDetailPage /></ProtectedRoute>} />
            <Route path="/vendor/bids/workspace/:tenderId" element={<ProtectedRoute allowedRoles={['VENDOR']}><BidWorkspacePage /></ProtectedRoute>} />

            {/* Evaluation Committee */}
            <Route path="/committee" element={<ProtectedRoute allowedRoles={['COMMITTEE_MEMBER', 'SUPER_ADMIN']}><CommitteeDashboardPage /></ProtectedRoute>} />
            <Route path="/committee/tenders" element={<ProtectedRoute allowedRoles={['COMMITTEE_MEMBER', 'SUPER_ADMIN']}><CommitteeAssignedTendersPage /></ProtectedRoute>} />
            <Route path="/committee/conflicts" element={<ProtectedRoute allowedRoles={['COMMITTEE_MEMBER', 'SUPER_ADMIN']}><ConflictDeclarationPage /></ProtectedRoute>} />
            <Route path="/committee/opening" element={<ProtectedRoute allowedRoles={['COMMITTEE_MEMBER', 'PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><BidOpeningRecordsPage /></ProtectedRoute>} />
            <Route path="/committee/evaluations" element={<ProtectedRoute allowedRoles={['COMMITTEE_MEMBER', 'SUPER_ADMIN']}><EvaluationScoringWorkspacePage /></ProtectedRoute>} />

            {/* Approver */}
            <Route path="/approver" element={<ProtectedRoute allowedRoles={['APPROVER', 'SUPER_ADMIN']}><ApproverDashboardPage /></ProtectedRoute>} />
            <Route path="/approver/queue" element={<ProtectedRoute allowedRoles={['APPROVER', 'SUPER_ADMIN']}><ApprovalsQueuePage /></ProtectedRoute>} />
            <Route path="/approver/reviews/:id" element={<ProtectedRoute allowedRoles={['APPROVER', 'SUPER_ADMIN']}><ApprovalReviewDetailPage /></ProtectedRoute>} />
            <Route path="/approver/awards" element={<ProtectedRoute allowedRoles={['APPROVER', 'PROCUREMENT_OFFICER', 'SUPER_ADMIN']}><AwardsManagementPage /></ProtectedRoute>} />

            {/* Contracts & Reports */}
            <Route path="/contracts" element={<ContractsListPage />} />
            <Route path="/contracts/:id" element={<ContractDetailPage />} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'APPROVER', 'DEPARTMENT_REP']}><ReportsAnalyticsPage /></ProtectedRoute>} />
          </Route>

          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
