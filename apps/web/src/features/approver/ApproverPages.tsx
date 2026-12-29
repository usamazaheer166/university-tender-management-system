import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { ApprovalItem } from '@utms/shared-types';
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
  Modal,
  PageSkeleton,
  PageTransition,
  StatCard,
  StatusBadge,
  Textarea,
  WorkflowStepper,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';

const APPROVAL_STEPS = [
  'RECOMMENDATION_PREPARED',
  'SUBMITTED_FOR_APPROVAL',
  'APPROVED',
  'AWARD_PUBLISHED',
];

export function ApproverDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => api.approvals.list({ pageSize: 30 }),
  });

  if (isLoading) return <PageSkeleton />;
  const items = data?.data || [];
  const pending = items.filter((a) => a.status === 'SUBMITTED_FOR_APPROVAL');
  const approved = items.filter((a) => ['APPROVED', 'AWARD_PUBLISHED'].includes(a.status));
  const rejected = items.filter((a) => a.status === 'REJECTED');
  const returned = items.filter((a) => a.status === 'RETURNED_FOR_REVISION');

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Approver / Procurement Head Workspace"
        description="Review consolidated evaluation committee reports, issue binding award decisions, and authorize public award notices."
        actions={
          <Link to="/approver/queue">
            <Button variant="accent" size="sm" leftIcon={<ClipboardCheck className="h-4 w-4" />}>
              Review Queue ({pending.length})
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Pending Approvals" value={pending.length} icon={<Clock className="h-4.5 w-4.5" />} tone="amber" />
        <StatCard label="Approved Awards" value={approved.length} icon={<CheckCircle2 className="h-4.5 w-4.5" />} tone="emerald" />
        <StatCard label="Returned for Revision" value={returned.length} icon={<RefreshCw className="h-4.5 w-4.5" />} tone="blue" />
        <StatCard label="Rejected Decisions" value={rejected.length} icon={<XCircle className="h-4.5 w-4.5" />} tone="rose" />
      </div>

      <Card>
        <CardHeader title="Recommendations Awaiting Executive Decision" action={<Link to="/approver/queue" className="text-xs font-semibold text-teal-700">All Items →</Link>} />
        <CardContent className="divide-y divide-slate-100 p-0">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/approver/reviews/${item.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-900">{item.tenderReference}</span>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">{item.tenderTitle}</p>
                <p className="text-xs text-slate-500">
                  Recommended: <strong>{item.recommendedVendorName}</strong> · {formatCurrency(item.recommendedAmount, item.currency)}
                </p>
              </div>
              <Button size="xs" variant="outline" className="shrink-0">Review Report</Button>
            </Link>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function ApprovalsQueuePage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => api.approvals.list({ pageSize: 30 }),
  });

  const columns: ColumnDef<ApprovalItem>[] = [
    {
      key: 'ref',
      header: 'Tender Reference',
      render: (a) => <span className="font-mono text-xs font-semibold text-navy-900">{a.tenderReference}</span>,
    },
    {
      key: 'title',
      header: 'Tender & Recommended Vendor',
      render: (a) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{a.tenderTitle}</p>
          <p className="text-xs text-slate-500">Winner: {a.recommendedVendorName} · {a.departmentName}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Recommended vs Budget',
      align: 'right',
      render: (a) => (
        <div className="text-xs tabular-nums">
          <p className="font-bold text-navy-900">{formatCurrency(a.recommendedAmount, a.currency)}</p>
          <p className="text-slate-500">Budget: {formatCurrency(a.estimatedBudget, a.currency)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Approval Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (a) => (
        <Button size="xs" variant="outline" onClick={() => navigate(`/approver/reviews/${a.id}`)}>
          Review Dossier
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Approval Queue"
        description="Inspect committee evaluation reports and execute formal approve, reject, or return decisions."
      />
      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(a) => a.id}
          loading={isLoading}
          onRowClick={(a) => navigate(`/approver/reviews/${a.id}`)}
        />
      )}
    </PageTransition>
  );
}

export function ApprovalReviewDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [action, setAction] = useState<'approve' | 'reject' | 'return' | null>(null);
  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [awardConditions, setAwardConditions] = useState('Subject to contract execution within 14 business days and performance bond confirmation.');
  const [publishPublic, setPublishPublic] = useState(true);

  const { data: item, isLoading, isError, refetch } = useQuery({
    queryKey: ['approval-detail', id],
    queryFn: () => api.approvals.getById(id),
    enabled: Boolean(id),
  });

  const decisionMut = useMutation({
    mutationFn: async ({ kind, reason }: { kind: 'approve' | 'reject' | 'return'; reason: string }) => {
      if (kind === 'approve') return api.approvals.approve(id, reason);
      if (kind === 'reject') return api.approvals.reject(id, reason);
      return api.approvals.returnForRevision(id, reason);
    },
    onSuccess: () => {
      setAction(null);
      void qc.invalidateQueries({ queryKey: ['approval-detail', id] });
      void qc.invalidateQueries({ queryKey: ['approvals'] });
      toast({ tone: 'success', title: 'Approval Decision Recorded', description: 'Identity, rationale, and timestamp logged on backend.' });
    },
  });

  const awardMut = useMutation({
    mutationFn: () => {
      if (!item) throw new Error('No approval item');
      return api.approvals.createAward(item.tenderId, {
        tenderReference: item.tenderReference,
        tenderTitle: item.tenderTitle,
        winningVendorName: item.recommendedVendorName,
        awardAmount: item.recommendedAmount,
        rationaleSummary: item.recommendationRationale,
        conditions: awardConditions,
        isPublished: publishPublic,
      });
    },
    onSuccess: (award) => {
      setAwardModalOpen(false);
      void qc.invalidateQueries({ queryKey: ['approval-detail', id] });
      void qc.invalidateQueries({ queryKey: ['public-awards'] });
      toast({
        tone: 'success',
        title: `Award ${award.awardReference} Created`,
        description: award.isPublished ? 'Published to Public Award Notices.' : 'Saved as internal award record.',
      });
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !item) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Evaluation Review: ${item.tenderReference}`}
        description={item.tenderTitle}
        badge={<StatusBadge status={item.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            {item.status === 'SUBMITTED_FOR_APPROVAL' && (
              <>
                <Button variant="accent" size="sm" onClick={() => setAction('approve')}>Approve Recommendation</Button>
                <Button variant="outline" size="sm" onClick={() => setAction('return')}>Send Back for Revision</Button>
                <Button variant="danger" size="sm" onClick={() => setAction('reject')}>Reject</Button>
              </>
            )}
            {item.status === 'APPROVED' && (
              <Button variant="primary" size="sm" leftIcon={<Award className="h-4 w-4" />} onClick={() => setAwardModalOpen(true)}>
                Generate & Publish Award Notice
              </Button>
            )}
          </div>
        }
      />

      <Card>
        <CardHeader title="Approval Workflow Stage" />
        <CardContent>
          <WorkflowStepper steps={APPROVAL_STEPS} currentStatus={item.status} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader title="Committee Evaluation Summary & Budget Alignment" />
            <CardContent className="space-y-4 text-sm text-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs">
                <div><span className="text-slate-500">Recommended Vendor</span><p className="font-bold text-slate-900 mt-0.5">{item.recommendedVendorName}</p></div>
                <div><span className="text-slate-500">Recommended Award</span><p className="text-base font-bold text-teal-800 mt-0.5 tabular-nums">{formatCurrency(item.recommendedAmount, item.currency)}</p></div>
                <div><span className="text-slate-500">Approved Budget</span><p className="text-base font-bold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(item.estimatedBudget, item.currency)}</p></div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Evaluation Summary</h3>
                <p className="leading-relaxed">{item.evaluationSummary}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Committee Rationale</h3>
                <p className="leading-relaxed">{item.recommendationRationale}</p>
              </div>
              {item.supportingDocuments.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Supporting Evaluation Dossier</p>
                  {item.supportingDocuments.map((d) => (
                    <div key={d.id} className="rounded-lg border border-slate-200 px-3 py-2 text-xs flex items-center gap-2">
                      <FileText className="h-4 w-4 text-navy-700" />
                      <span className="font-medium">{d.fileName}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader title="Approval Chain & Decision Evidence" />
          <CardContent className="space-y-3">
            {item.decisions.length === 0 ? (
              <p className="text-xs text-slate-500">No executive decision recorded yet.</p>
            ) : (
              item.decisions.map((dec) => (
                <div key={dec.id} className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={dec.decision} />
                    <span className="text-[11px] font-mono text-slate-500">{formatDate(dec.decidedAt, true)}</span>
                  </div>
                  <p className="font-semibold text-slate-900">{dec.approverName}</p>
                  <p className="text-[11px] text-slate-500">{dec.approverTitle}</p>
                  <p className="text-slate-700 pt-1">{dec.reason}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={action !== null}
        onClose={() => setAction(null)}
        destructive={action === 'reject'}
        requireReason
        loading={decisionMut.isPending}
        title={
          action === 'approve'
            ? 'Approve Award Recommendation'
            : action === 'reject'
            ? 'Reject Award Recommendation'
            : 'Return Recommendation to Committee'
        }
        description="Your identity, decision rationale, and server timestamp will be permanently recorded as binding approval evidence."
        confirmLabel="Record Decision"
        onConfirm={async (reason) => {
          if (action && reason) await decisionMut.mutateAsync({ kind: action, reason });
        }}
      />

      <Modal
        open={awardModalOpen}
        onClose={() => setAwardModalOpen(false)}
        title="Award Creation & Public Notice Preview"
        description="Winner and award amount are sourced directly from authorized backend approval data."
        footer={
          <>
            <Button variant="outline" onClick={() => setAwardModalOpen(false)}>Cancel</Button>
            <Button variant="accent" loading={awardMut.isPending} onClick={() => awardMut.mutate()}>
              {publishPublic ? 'Confirm & Publish Award Notice' : 'Create Internal Award'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <p><strong>Tender:</strong> {item.tenderReference} — {item.tenderTitle}</p>
            <p><strong>Authorized Winner:</strong> {item.recommendedVendorName}</p>
            <p><strong>Award Amount:</strong> {formatCurrency(item.recommendedAmount, item.currency)}</p>
          </div>
          <Textarea label="Award Conditions" rows={3} value={awardConditions} onChange={(e) => setAwardConditions(e.target.value)} />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={publishPublic} onChange={(e) => setPublishPublic(e.target.checked)} className="rounded border-slate-300 text-teal-600" />
            <span>Publish authorized award notice immediately to the Public Tender Portal</span>
          </label>
        </div>
      </Modal>
    </PageTransition>
  );
}

export function AwardsManagementPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-awards-mgmt'],
    queryFn: () => api.approvals.listPublicAwards({ pageSize: 30 }),
  });

  if (isLoading) return <PageSkeleton />;
  const awards = data?.data || [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Awards & Published Notices"
        description="Authorized university tender awards ready for contract execution."
        actions={
          <Link to="/contracts">
            <Button variant="primary" size="sm">Manage Contracts →</Button>
          </Link>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {awards.map((a) => (
          <Card key={a.id} hover>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-mono font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">{a.awardReference}</span>
                <Badge tone={a.contractCreated ? 'teal' : 'amber'}>{a.contractCreated ? 'Contract Executed' : 'Pending Contract'}</Badge>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{a.tenderTitle}</h3>
              <p className="text-slate-600">Winner: <strong>{a.winningVendorName}</strong></p>
              <p className="text-base font-bold text-navy-900 tabular-nums">{formatCurrency(a.awardAmount, a.currency)}</p>
              <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                <span className="text-slate-500">{formatDate(a.awardDate)}</span>
                <Link to={`/awards/${a.id}`} className="font-semibold text-teal-700 hover:underline">Public Notice →</Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageTransition>
  );
}
