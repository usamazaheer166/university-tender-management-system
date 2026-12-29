import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Gavel,
  ScrollText,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import type { RoleCode, UserProfile, VendorProfile } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ConfirmDialog,
  DataTable,
  ErrorState,
  Input,
  Modal,
  PageSkeleton,
  PageTransition,
  Select,
  StatCard,
  StatusBadge,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatDate, humanizeEnum } from '@/lib/utils';

const PIE_COLORS = ['#0B192C', '#0D9488', '#10B981', '#F59E0B', '#6366F1'];

export function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.reports.getDashboardStats(),
  });
  const { data: auditRes } = useQuery({
    queryKey: ['admin-audit-recent'],
    queryFn: () => api.reports.listAuditLogs({ pageSize: 6 }),
  });

  if (isLoading || !stats) return <PageSkeleton />;

  const trendData = [
    { month: 'Aug', tenders: 4, bids: 14 },
    { month: 'Sep', tenders: 6, bids: 21 },
    { month: 'Oct', tenders: 5, bids: 19 },
    { month: 'Nov', tenders: 8, bids: 32 },
    { month: 'Dec', tenders: stats.totalTenders, bids: stats.totalSubmittedBids + 18 },
  ];

  const pieData = [
    { name: 'Open', value: Math.max(1, stats.openTenders) },
    { name: 'Evaluation', value: Math.max(1, stats.underEvaluationTenders) },
    { name: 'Awarded', value: Math.max(1, stats.awardedTenders) },
    { name: 'Draft', value: Math.max(1, stats.draftTenders) },
    { name: 'Closed', value: Math.max(1, stats.closedTenders) },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Super Admin Overview"
        description="System-wide telemetry across users, vendors, university departments, tenders, bids, and immutable audit events."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/users"><Button variant="outline" size="sm" leftIcon={<Users className="h-4 w-4" />}>Users</Button></Link>
            <Link to="/admin/audit-logs"><Button variant="primary" size="sm" leftIcon={<ScrollText className="h-4 w-4" />}>Audit Logs</Button></Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <StatCard label="Total Users" value={stats.totalUsers} icon={<Users className="h-4 w-4" />} tone="navy" />
        <StatCard label="Total Vendors" value={stats.totalVendors} icon={<Briefcase className="h-4 w-4" />} tone="teal" />
        <StatCard label="Pending Vendors" value={stats.pendingVendorApprovals} icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Departments" value={stats.totalDepartments} icon={<Building2 className="h-4 w-4" />} tone="blue" />
        <StatCard label="Total Tenders" value={stats.totalTenders} icon={<FileText className="h-4 w-4" />} tone="navy" />
        <StatCard label="Open Tenders" value={stats.openTenders} icon={<CheckCircle2 className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Closed Tenders" value={stats.closedTenders} icon={<FileText className="h-4 w-4" />} tone="navy" />
        <StatCard label="Under Evaluation" value={stats.underEvaluationTenders} icon={<Gavel className="h-4 w-4" />} tone="teal" />
        <StatCard label="Awarded Tenders" value={stats.awardedTenders} icon={<Award className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Submitted Bids" value={stats.totalSubmittedBids} icon={<FileCheck2 className="h-4 w-4" />} tone="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Procurement Activity & Bid Participation Trend" />
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="bids" stroke="#0D9488" fill="#CCFBF1" strokeWidth={2} name="Sealed Bids" />
                <Area type="monotone" dataKey="tenders" stroke="#0B192C" fill="#E6EEF8" strokeWidth={2} name="Tenders" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Tender Status Breakdown" />
          <CardContent className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-3 text-[11px] text-slate-600">
              {pieData.map((d, i) => (
                <span key={d.name} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {d.name}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Recent System Audit Activity" action={<Link to="/admin/audit-logs" className="text-xs font-semibold text-teal-700">Full Audit Log →</Link>} />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(auditRes?.data || []).map((a) => (
              <div key={a.id} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-navy-900">{a.action}</span>
                    <StatusBadge status={a.severity} />
                  </div>
                  <p className="text-slate-600 mt-0.5 truncate">{a.summary}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{formatDate(a.timestamp)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="System Announcements & Governance Status" />
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-1">
              <p className="font-semibold text-teal-950">FY2027 Two-Envelope Policy Active</p>
              <p className="text-teal-900/80">All competitive tenders exceeding $100,000 enforce separated technical and financial opening stages.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
              <p className="font-semibold text-slate-900">Append-Only Audit Enforcement</p>
              <p className="text-slate-600">Audit records are read-only across all frontend interfaces. Retention and backup policies are managed on the backend.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function AdminUsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ user: UserProfile; nextStatus: UserProfile['status'] } | null>(null);

  const [newUser, setNewUser] = useState({
    firstName: '',
    lastName: '',
    email: '',
    jobTitle: '',
    role: 'DEPARTMENT_REP' as RoleCode,
    departmentId: 'dept-biomed',
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users', { search, statusFilter }],
    queryFn: () => api.users.list({ search: search || undefined, status: statusFilter || undefined, pageSize: 20 }),
  });

  const { data: deptsRes } = useQuery({
    queryKey: ['departments-admin-users'],
    queryFn: () => api.departments.list({ pageSize: 50 }),
  });

  const createMut = useMutation({
    mutationFn: () =>
      api.users.create({
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        jobTitle: newUser.jobTitle,
        roles: [newUser.role],
        departmentId: newUser.departmentId,
      }),
    onSuccess: (u) => {
      setCreateOpen(false);
      setNewUser({ firstName: '', lastName: '', email: '', jobTitle: '', role: 'DEPARTMENT_REP', departmentId: 'dept-biomed' });
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ tone: 'success', title: 'User Account Created', description: `${u.email} provisioned.` });
    },
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: UserProfile['status']; reason?: string }) =>
      api.users.updateStatus(id, status, reason),
    onSuccess: () => {
      setStatusTarget(null);
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ tone: 'success', title: 'User Status Updated', description: 'Recorded in append-only audit log.' });
    },
  });

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: RoleCode }) => api.users.updateRoles(id, [role]),
    onSuccess: (updated) => {
      setInspectUser(updated);
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ tone: 'success', title: 'Role Assignment Updated' });
    },
  });

  const columns: ColumnDef<UserProfile>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{u.firstName} {u.lastName}</p>
          <p className="text-xs text-slate-500">{u.email} · @{u.username}</p>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Roles & Scope',
      render: (u) => (
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1">
            {u.roles.map((r) => <Badge key={r} tone="navy">{humanizeEnum(r)}</Badge>)}
          </div>
          {u.departmentName && <p className="text-[11px] text-slate-500">{u.departmentName}</p>}
          {u.vendorName && <p className="text-[11px] text-slate-500">{u.vendorName}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (u) => <span className="text-xs text-slate-500">{formatDate(u.lastLoginAt, true)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button size="xs" variant="outline" onClick={() => setInspectUser(u)}>Manage</Button>
          {u.status === 'ACTIVE' ? (
            <Button size="xs" variant="ghost" className="text-rose-600" onClick={() => setStatusTarget({ user: u, nextStatus: 'SUSPENDED' })}>
              Suspend
            </Button>
          ) : (
            <Button size="xs" variant="subtle" onClick={() => setStatusTarget({ user: u, nextStatus: 'ACTIVE' })}>
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="User Management"
        description="Provision university staff accounts, assign RBAC roles and department memberships, and manage account status."
        actions={
          <Button variant="accent" size="sm" leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create Staff User
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <Input placeholder="Search name, email, or username..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All Account Statuses"
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
            { value: 'INACTIVE', label: 'Inactive' },
            { value: 'SUSPENDED', label: 'Suspended' },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(u) => u.id}
          loading={isLoading}
          mobileCard={(u) => (
            <div className="space-y-2">
              <div className="flex justify-between">
                <p className="text-sm font-semibold">{u.firstName} {u.lastName}</p>
                <StatusBadge status={u.status} />
              </div>
              <p className="text-xs text-slate-500">{u.email}</p>
              <Button size="xs" variant="outline" onClick={() => setInspectUser(u)}>Manage User</Button>
            </div>
          )}
        />
      )}

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create University Staff Account"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="accent"
              disabled={!newUser.firstName.trim() || !newUser.email.includes('@')}
              loading={createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              Create Account
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" required value={newUser.firstName} onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })} />
            <Input label="Last Name" required value={newUser.lastName} onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })} />
          </div>
          <Input label="Institutional Email" type="email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
          <Input label="Job Title" value={newUser.jobTitle} onChange={(e) => setNewUser({ ...newUser, jobTitle: e.target.value })} />
          <Select
            label="Primary Role"
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value as RoleCode })}
            options={[
              { value: 'DEPARTMENT_REP', label: 'Department Representative' },
              { value: 'PROCUREMENT_OFFICER', label: 'Procurement Officer' },
              { value: 'COMMITTEE_MEMBER', label: 'Evaluation Committee Member' },
              { value: 'APPROVER', label: 'Approver / Procurement Head' },
              { value: 'SUPER_ADMIN', label: 'Super Admin' },
            ]}
          />
          <Select
            label="Department Membership"
            value={newUser.departmentId}
            onChange={(e) => setNewUser({ ...newUser, departmentId: e.target.value })}
            options={(deptsRes?.data || []).map((d) => ({ value: d.id, label: d.name }))}
          />
        </div>
      </Modal>

      {/* Inspect / Edit User Modal */}
      <Modal
        open={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title={inspectUser ? `${inspectUser.firstName} ${inspectUser.lastName}` : ''}
        description={inspectUser?.email}
      >
        {inspectUser && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={inspectUser.status} />
              {inspectUser.departmentName && <Badge tone="teal">{inspectUser.departmentName}</Badge>}
            </div>
            <Select
              label="Assigned Primary Role"
              value={inspectUser.roles[0]}
              onChange={(e) => roleMut.mutate({ id: inspectUser.id, role: e.target.value as RoleCode })}
              options={[
                { value: 'SUPER_ADMIN', label: 'Super Admin' },
                { value: 'PROCUREMENT_OFFICER', label: 'Procurement Officer' },
                { value: 'DEPARTMENT_REP', label: 'Department Representative' },
                { value: 'COMMITTEE_MEMBER', label: 'Evaluation Committee Member' },
                { value: 'APPROVER', label: 'Approver' },
                { value: 'VENDOR', label: 'Vendor / Supplier' },
              ]}
            />
            <div>
              <p className="font-semibold text-slate-700 mb-1.5">Effective Permissions ({inspectUser.permissions.length})</p>
              <div className="flex flex-wrap gap-1">
                {inspectUser.permissions.map((p) => (
                  <span key={p} className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded">{p}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        destructive={statusTarget?.nextStatus === 'SUSPENDED'}
        requireReason
        loading={statusMut.isPending}
        title={statusTarget?.nextStatus === 'SUSPENDED' ? 'Suspend User Account' : 'Activate User Account'}
        description={`Change account status for ${statusTarget?.user.email} to ${statusTarget?.nextStatus}.`}
        confirmLabel="Confirm Status Change"
        onConfirm={async (reason) => {
          if (statusTarget) {
            await statusMut.mutateAsync({ id: statusTarget.user.id, status: statusTarget.nextStatus, reason });
          }
        }}
      />
    </PageTransition>
  );
}

export function AdminVendorsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [actionTarget, setActionTarget] = useState<{
    vendor: VendorProfile;
    action: 'verify' | 'reject' | 'requestInfo' | 'suspend' | 'reinstate';
  } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-vendors', search],
    queryFn: () => api.vendors.list({ search: search || undefined, pageSize: 20 }),
  });

  const actionMut = useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: string; reason: string }) => {
      if (action === 'verify') return api.vendors.verify(id, reason);
      if (action === 'reject') return api.vendors.reject(id, reason);
      if (action === 'requestInfo') return api.vendors.requestInfo(id, reason);
      if (action === 'suspend') return api.vendors.suspend(id, reason);
      return api.vendors.reinstate(id, reason);
    },
    onSuccess: () => {
      setActionTarget(null);
      void qc.invalidateQueries({ queryKey: ['admin-vendors'] });
      toast({ tone: 'success', title: 'Vendor Verification Status Updated' });
    },
  });

  const columns: ColumnDef<VendorProfile>[] = [
    {
      key: 'name',
      header: 'Company & Registration',
      render: (v) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{v.legalName}</p>
          <p className="text-xs text-slate-500 font-mono">{v.registrationNumber} · {v.taxId}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Primary Contact',
      render: (v) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{v.primaryContactName}</p>
          <p className="text-slate-500">{v.primaryContactEmail}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Verification Status',
      render: (v) => <StatusBadge status={v.verificationStatus} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (v) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          {v.verificationStatus !== 'APPROVED' && (
            <Button size="xs" variant="accent" onClick={() => setActionTarget({ vendor: v, action: 'verify' })}>Approve</Button>
          )}
          {v.verificationStatus === 'PENDING_VERIFICATION' && (
            <>
              <Button size="xs" variant="outline" onClick={() => setActionTarget({ vendor: v, action: 'requestInfo' })}>Request Info</Button>
              <Button size="xs" variant="danger" onClick={() => setActionTarget({ vendor: v, action: 'reject' })}>Reject</Button>
            </>
          )}
          {v.verificationStatus === 'APPROVED' && (
            <Button size="xs" variant="ghost" className="text-rose-600" onClick={() => setActionTarget({ vendor: v, action: 'suspend' })}>Suspend</Button>
          )}
          {v.verificationStatus === 'SUSPENDED' && (
            <Button size="xs" variant="outline" onClick={() => setActionTarget({ vendor: v, action: 'reinstate' })}>Reinstate</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Vendor Verification & Directory"
        description="Verify supplier documents, approve or reject registrations, request clarifications, and suspend/reinstate with mandatory audit reasons."
      />
      <div className="max-w-md">
        <Input placeholder="Search company name, reg #, or tax ID..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
      </div>
      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable data={data?.data || []} columns={columns} keyExtractor={(v) => v.id} loading={isLoading} />
      )}

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        destructive={actionTarget?.action === 'reject' || actionTarget?.action === 'suspend'}
        requireReason
        loading={actionMut.isPending}
        title={`Vendor Action: ${actionTarget ? humanizeEnum(actionTarget.action.toUpperCase()) : ''}`}
        description={`Confirm status transition for ${actionTarget?.vendor.legalName}. Reason is recorded in audit logs and vendor review notes.`}
        confirmLabel="Confirm Action"
        onConfirm={async (reason) => {
          if (actionTarget && reason) {
            await actionMut.mutateAsync({ id: actionTarget.vendor.id, action: actionTarget.action, reason });
          }
        }}
      />
    </PageTransition>
  );
}
