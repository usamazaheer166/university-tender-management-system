import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileEdit,
  FilePlus2,
  FileText,
  Gavel,
  Inbox,
  PauseCircle,
  Plus,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import type { Tender } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  ActivityTimeline,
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
  Textarea,
  WorkflowStepper,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatCurrency, formatDate, formatDeadlineCountdown, humanizeEnum } from '@/lib/utils';

const TENDER_PIPELINE_STEPS = [
  'DRAFT',
  'PENDING_APPROVAL',
  'PUBLISHED',
  'OPEN',
  'CLOSED',
  'OPENING',
  'UNDER_EVALUATION',
  'PENDING_AWARD_APPROVAL',
  'AWARDED',
  'CONTRACT_ACTIVE',
  'COMPLETED',
];

export function ProcurementDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['procurement-stats'],
    queryFn: () => api.reports.getDashboardStats(),
  });
  const { data: tendersRes } = useQuery({
    queryKey: ['procurement-tenders-dash'],
    queryFn: () => api.tenders.list({ pageSize: 8 }),
  });
  const { data: reqsRes } = useQuery({
    queryKey: ['procurement-reqs-dash'],
    queryFn: () => api.procurement.list({ pageSize: 5 }),
  });

  if (isLoading || !stats) return <PageSkeleton />;

  const chartData = [
    { stage: 'Draft', count: stats.draftTenders },
    { stage: 'Open', count: stats.openTenders },
    { stage: 'Closing Soon', count: stats.closingSoonTenders },
    { stage: 'Closed', count: stats.closedTenders },
    { stage: 'Evaluation', count: stats.underEvaluationTenders },
    { stage: 'Award Pend.', count: stats.pendingAwardApprovals },
    { stage: 'Awarded', count: stats.awardedTenders },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Procurement Officer Workspace"
        description="Orchestrate university procurement requests, tender authoring, amendments, vendor verification, and timelines."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/procurement/requests">
              <Button variant="outline" size="sm" leftIcon={<Inbox className="h-4 w-4" />}>
                Request Inbox ({stats.pendingProcurementRequests})
              </Button>
            </Link>
            <Link to="/procurement/tenders/new">
              <Button variant="accent" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                Create Tender Wizard
              </Button>
            </Link>
          </div>
        }
      />

      {/* Full Procurement KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
        <StatCard label="Total Tenders" value={stats.totalTenders} icon={<FileText className="h-4 w-4" />} tone="navy" />
        <StatCard label="Draft Tenders" value={stats.draftTenders} icon={<FileEdit className="h-4 w-4" />} tone="blue" />
        <StatCard label="Pending Approvals" value={stats.pendingApprovals} icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Open Tenders" value={stats.openTenders} icon={<CheckCircle2 className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Closing Soon" value={stats.closingSoonTenders} icon={<CalendarClock className="h-4 w-4" />} tone="rose" />
        <StatCard label="Under Evaluation" value={stats.underEvaluationTenders} icon={<Gavel className="h-4 w-4" />} tone="teal" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <StatCard label="Published" value={stats.publishedTenders} icon={<Send className="h-4 w-4" />} tone="teal" />
        <StatCard label="Closed" value={stats.closedTenders} icon={<XCircle className="h-4 w-4" />} tone="navy" />
        <StatCard label="Pending Award" value={stats.pendingAwardApprovals} icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Awarded" value={stats.awardedTenders} icon={<Award className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Pending Requests" value={stats.pendingProcurementRequests} icon={<Inbox className="h-4 w-4" />} tone="blue" />
      </div>

      {/* Charts + Pending Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Tender Lifecycle Distribution" description="Active university tenders by workflow stage." />
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Incoming Department Requests"
            action={<Link to="/procurement/requests" className="text-xs font-semibold text-teal-700">Inbox →</Link>}
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(reqsRes?.data || []).map((req) => (
              <Link
                key={req.id}
                to={`/procurement/requests/${req.id}`}
                className="block px-5 py-3.5 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[11px] font-semibold text-navy-900">{req.referenceNumber}</span>
                  <StatusBadge status={req.status} />
                </div>
                <p className="text-xs font-semibold text-slate-900 line-clamp-1">{req.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{req.departmentName}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Tenders */}
      <Card>
        <CardHeader
          title="Recent Tenders & Deadlines"
          action={<Link to="/procurement/tenders"><Button size="xs" variant="outline">Manage All Tenders</Button></Link>}
        />
        <CardContent className="divide-y divide-slate-100 p-0">
          {(tendersRes?.data || []).slice(0, 5).map((t) => (
            <Link
              key={t.id}
              to={`/procurement/tenders/${t.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
                  <StatusBadge status={t.status} />
                  {t.status === 'OPEN' && formatDeadlineCountdown(t.submissionDeadline).isUrgent && (
                    <Badge tone="amber">Closing Soon</Badge>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate mt-1">{t.title}</p>
              </div>
              <div className="text-xs text-slate-500 shrink-0 text-right">
                <p>Deadline: <strong className="text-slate-800">{formatDate(t.submissionDeadline)}</strong></p>
                <p>{t.bidCount ?? 0} sealed bids received</p>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function ProcurementTendersListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['procurement-tenders', { search, status, page }],
    queryFn: () =>
      api.tenders.list({
        search: search || undefined,
        status: status || undefined,
        page,
        pageSize: 10,
      }),
  });

  const columns: ColumnDef<Tender>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (t) => <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>,
    },
    {
      key: 'title',
      header: 'Tender & Department',
      render: (t) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">{t.departmentName} · {t.categoryName}</p>
        </div>
      ),
    },
    {
      key: 'budget',
      header: 'Budget',
      align: 'right',
      render: (t) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(t.estimatedBudget, t.currency)}</span>,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (t) => <span className="text-xs tabular-nums">{formatDate(t.submissionDeadline)}</span>,
    },
    {
      key: 'bids',
      header: 'Bids',
      align: 'center',
      render: (t) => <Badge tone="slate">{t.bidCount ?? 0}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (t) => (
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button size="xs" variant="outline" onClick={() => navigate(`/procurement/tenders/${t.id}`)}>
            Manage
          </Button>
          {t.status === 'DRAFT' && (
            <Button size="xs" variant="ghost" onClick={() => navigate(`/procurement/tenders/${t.id}/edit`)}>
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Tender Management"
        description="Author, preview, publish, amend, extend, suspend, close, and monitor university tenders."
        actions={
          <Link to="/procurement/tenders/new">
            <Button variant="accent" leftIcon={<FilePlus2 className="h-4 w-4" />}>
              New Tender Wizard
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <Input
          placeholder="Search reference or title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder="All Statuses"
          options={[
            { value: 'DRAFT', label: 'Draft' },
            { value: 'OPEN', label: 'Open' },
            { value: 'CLOSED', label: 'Closed' },
            { value: 'UNDER_EVALUATION', label: 'Under Evaluation' },
            { value: 'PENDING_AWARD_APPROVAL', label: 'Pending Award Approval' },
            { value: 'AWARDED', label: 'Awarded' },
            { value: 'CONTRACT_ACTIVE', label: 'Contract Active' },
            { value: 'SUSPENDED', label: 'Suspended' },
            { value: 'CANCELLED', label: 'Cancelled' },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(t) => t.id}
          loading={isLoading}
          onRowClick={(t) => navigate(`/procurement/tenders/${t.id}`)}
          pagination={data?.pagination ? { ...data.pagination, onPageChange: setPage } : undefined}
          mobileCard={(t) => (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
                <StatusBadge status={t.status} />
              </div>
              <p className="text-sm font-semibold text-slate-900">{t.title}</p>
              <p className="text-xs text-slate-500">
                Due {formatDate(t.submissionDeadline)} · {t.bidCount ?? 0} sealed bids
              </p>
            </div>
          )}
        />
      )}
    </PageTransition>
  );
}

export function ProcurementTenderDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [amendOpen, setAmendOpen] = useState(false);
  const [amendTitle, setAmendTitle] = useState('');
  const [amendSummary, setAmendSummary] = useState('');
  const [amendReason, setAmendReason] = useState('');

  const [extendOpen, setExtendOpen] = useState(false);
  const [newDeadline, setNewDeadline] = useState('');
  const [extendReason, setExtendReason] = useState('');

  const [confirmAction, setConfirmAction] = useState<'publish' | 'close' | 'suspend' | 'cancel' | null>(null);

  const { data: tender, isLoading, isError, refetch } = useQuery({
    queryKey: ['procurement-tender', id],
    queryFn: () => api.tenders.getById(id),
    enabled: Boolean(id),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['procurement-tender', id] });
    void qc.invalidateQueries({ queryKey: ['procurement-tenders'] });
  };

  const adminMut = useMutation({
    mutationFn: async ({ action, reason }: { action: 'publish' | 'close' | 'suspend' | 'cancel'; reason?: string }) => {
      if (action === 'publish') return api.tenders.publish(id);
      if (action === 'close') return api.tenders.close(id);
      if (action === 'suspend') return api.tenders.suspend(id, reason || '');
      return api.tenders.cancel(id, reason || '');
    },
    onSuccess: () => {
      setConfirmAction(null);
      invalidate();
      toast({ tone: 'success', title: 'Tender Updated', description: 'Workflow state transition recorded in audit log.' });
    },
  });

  const amendMut = useMutation({
    mutationFn: () => api.tenders.amend(id, { title: amendTitle, summary: amendSummary, reason: amendReason }),
    onSuccess: () => {
      setAmendOpen(false);
      setAmendTitle('');
      setAmendSummary('');
      setAmendReason('');
      invalidate();
      toast({ tone: 'success', title: 'Amendment Published', description: 'Registered interested vendors have been notified.' });
    },
  });

  const extendMut = useMutation({
    mutationFn: () => api.tenders.extendDeadline(id, { newDeadline, reason: extendReason }),
    onSuccess: () => {
      setExtendOpen(false);
      setNewDeadline('');
      setExtendReason('');
      invalidate();
      toast({ tone: 'success', title: 'Deadline Extended', description: 'Server cutoff updated and amendment notice logged.' });
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !tender) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={tender.title}
        description={`${tender.referenceNumber} · ${tender.departmentName} · ${humanizeEnum(tender.evaluationMethod)}`}
        badge={<StatusBadge status={tender.status} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/tenders/${tender.id}`}>
              <Button size="sm" variant="outline" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                Public Preview
              </Button>
            </Link>
            {tender.status === 'DRAFT' && (
              <>
                <Button size="sm" variant="outline" onClick={() => navigate(`/procurement/tenders/${tender.id}/edit`)}>
                  Edit Draft
                </Button>
                <Button size="sm" variant="accent" onClick={() => setConfirmAction('publish')}>
                  Publish Tender
                </Button>
              </>
            )}
            {tender.status === 'OPEN' && (
              <>
                <Button size="sm" variant="outline" onClick={() => setAmendOpen(true)}>Issue Amendment</Button>
                <Button size="sm" variant="outline" onClick={() => setExtendOpen(true)}>Extend Deadline</Button>
                <Button size="sm" variant="secondary" onClick={() => setConfirmAction('close')}>Close Bidding</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmAction('suspend')} leftIcon={<PauseCircle className="h-3.5 w-3.5" />}>
                  Suspend
                </Button>
              </>
            )}
            {!['CANCELLED', 'COMPLETED', 'AWARDED'].includes(tender.status) && (
              <Button size="sm" variant="danger" onClick={() => setConfirmAction('cancel')} leftIcon={<Ban className="h-3.5 w-3.5" />}>
                Cancel
              </Button>
            )}
          </div>
        }
      />

      <Card>
        <CardHeader title="Tender Lifecycle Status" />
        <CardContent>
          <WorkflowStepper steps={TENDER_PIPELINE_STEPS} currentStatus={tender.status} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader title="Specifications, Budget & Evaluation Criteria" />
            <CardContent className="space-y-4 text-sm text-slate-700">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-xs">
                <div>
                  <p className="text-slate-500">Estimated Budget</p>
                  <p className="font-bold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(tender.estimatedBudget, tender.currency)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Submission Deadline</p>
                  <p className="font-bold text-slate-900 mt-0.5">{formatDate(tender.submissionDeadline, true)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Sealed Bids Received</p>
                  <p className="font-bold text-teal-700 mt-0.5">{tender.bidCount ?? 0} (Contents Sealed)</p>
                </div>
                <div>
                  <p className="text-slate-500">Envelope Mode</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{tender.twoEnvelopeEnabled ? 'Two-Envelope' : 'Single-Envelope'}</p>
                </div>
              </div>
              <p className="leading-relaxed">{tender.description}</p>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Configured Evaluation Criteria</h3>
                <div className="space-y-2">
                  {tender.evaluationCriteria.map((c) => (
                    <div key={c.id} className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        <p className="text-slate-500">{c.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone={c.category === 'FINANCIAL' ? 'amber' : 'navy'}>{c.category}</Badge>
                        <span className="font-mono font-bold text-navy-900">{c.weightPercent}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title={`Amendment History (${tender.amendments.length})`} />
            <CardContent className="space-y-3">
              {tender.amendments.length === 0 ? (
                <p className="text-xs text-slate-500">No amendments issued for this tender.</p>
              ) : (
                tender.amendments.map((amd) => (
                  <div key={amd.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-amber-950">
                      <span>Amendment #{amd.amendmentNumber}: {amd.title}</span>
                      <span>{formatDate(amd.publishedAt)}</span>
                    </div>
                    <p className="text-slate-700">{amd.summary}</p>
                    <p className="text-slate-600"><strong>Audit Reason:</strong> {amd.reason}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader title="Tender Audit Timeline" />
          <CardContent>
            <ActivityTimeline events={tender.timeline} />
          </CardContent>
        </Card>
      </div>

      {/* Amendment Modal */}
      <Modal
        open={amendOpen}
        onClose={() => setAmendOpen(false)}
        title="Issue Official Tender Amendment"
        description="Amendments are permanently logged and dispatched to registered vendors."
        footer={
          <>
            <Button variant="outline" onClick={() => setAmendOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!amendTitle.trim() || !amendSummary.trim() || amendReason.trim().length < 8}
              loading={amendMut.isPending}
              onClick={() => amendMut.mutate()}
            >
              Publish Amendment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Amendment Title" required value={amendTitle} onChange={(e) => setAmendTitle(e.target.value)} placeholder="e.g., Clarification on Technical Annex B" />
          <Textarea label="Amendment Summary" required value={amendSummary} onChange={(e) => setAmendSummary(e.target.value)} rows={3} />
          <Textarea label="Mandatory Audit Reason" required value={amendReason} onChange={(e) => setAmendReason(e.target.value)} rows={2} placeholder="Document why this change is authorized..." />
        </div>
      </Modal>

      {/* Extend Deadline Modal */}
      <Modal
        open={extendOpen}
        onClose={() => setExtendOpen(false)}
        title="Extend Submission Deadline"
        description="Requires mandatory justification; automatically publishes an amendment notice."
        footer={
          <>
            <Button variant="outline" onClick={() => setExtendOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!newDeadline || extendReason.trim().length < 8}
              loading={extendMut.isPending}
              onClick={() => extendMut.mutate()}
            >
              Confirm Extension
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="New Submission Deadline" type="datetime-local" required value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} />
          <Textarea label="Mandatory Extension Reason" required value={extendReason} onChange={(e) => setExtendReason(e.target.value)} rows={3} />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        destructive={confirmAction === 'cancel' || confirmAction === 'suspend'}
        requireReason={confirmAction === 'cancel' || confirmAction === 'suspend'}
        loading={adminMut.isPending}
        title={
          confirmAction === 'publish'
            ? 'Publish Tender to Public Portal'
            : confirmAction === 'close'
            ? 'Close Bidding Window'
            : confirmAction === 'suspend'
            ? 'Suspend Tender'
            : 'Cancel Tender'
        }
        description={
          confirmAction === 'publish'
            ? 'Publishing makes this tender visible to public visitors and enables eligible verified vendors to prepare bids.'
            : confirmAction === 'close'
            ? 'Closing locks all submissions immediately and prepares the tender for authorized bid opening.'
            : confirmAction === 'suspend'
            ? 'Suspending pauses vendor submissions pending administrative resolution.'
            : 'Cancelling terminates the procurement cycle. This action requires a mandatory audit reason.'
        }
        confirmLabel="Confirm Action"
        onConfirm={async (reason) => {
          if (confirmAction) await adminMut.mutateAsync({ action: confirmAction, reason });
        }}
      />
    </PageTransition>
  );
}
