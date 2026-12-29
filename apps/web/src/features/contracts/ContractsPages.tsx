import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  FileSignature,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import type { Contract } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { useAuth } from '@/context/AuthContext';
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
  FileUploadDropzone,
  InlineBanner,
  Input,
  Modal,
  PageSkeleton,
  PageTransition,
  Select,
  StatCard,
  StatusBadge,
  Tabs,
  Textarea,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';

export function ContractsListPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { hasRole } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [contractNumber, setContractNumber] = useState(`CON-2026-${Math.floor(100 + Math.random() * 899)}`);
  const [awardId, setAwardId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10));
  const [termsSummary, setTermsSummary] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['contracts', { search, status }],
    queryFn: () => api.contracts.list({ search: search || undefined, status: status || undefined, pageSize: 20 }),
  });

  const { data: awardsRes } = useQuery({
    queryKey: ['public-awards-for-contracts'],
    queryFn: () => api.approvals.listPublicAwards({ pageSize: 30 }),
  });

  const createMut = useMutation({
    mutationFn: () => api.contracts.create({ contractNumber, awardId, startDate, endDate, termsSummary }),
    onSuccess: (created) => {
      setCreateOpen(false);
      void qc.invalidateQueries({ queryKey: ['contracts'] });
      toast({ tone: 'success', title: 'Contract Created', description: `${created.contractNumber} is now active.` });
      navigate(`/contracts/${created.id}`);
    },
  });

  const contracts = data?.data || [];
  const canManage = hasRole('PROCUREMENT_OFFICER', 'SUPER_ADMIN', 'APPROVER');

  const columns: ColumnDef<Contract>[] = [
    {
      key: 'num',
      header: 'Contract #',
      render: (c) => <span className="font-mono text-xs font-semibold text-navy-900">{c.contractNumber}</span>,
    },
    {
      key: 'title',
      header: 'Tender & Supplier',
      render: (c) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{c.tenderTitle}</p>
          <p className="text-xs text-slate-500">{c.vendorName} · {c.departmentName}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Contract Value',
      align: 'right',
      render: (c) => <span className="font-semibold tabular-nums">{formatCurrency(c.contractAmount, c.currency)}</span>,
    },
    {
      key: 'progress',
      header: 'Milestone Progress',
      render: (c) => (
        <div className="w-32 space-y-1">
          <div className="flex justify-between text-[11px] font-medium">
            <span>{c.milestoneProgressPercent}%</span>
            <span>{c.milestones.filter((m) => m.deliverableStatus === 'ACCEPTED').length}/{c.milestones.length}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-teal-600" style={{ width: `${c.milestoneProgressPercent}%` }} />
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <Button size="xs" variant="outline" onClick={() => navigate(`/contracts/${c.id}`)}>Manage</Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Contract & Delivery Tracking"
        description="Manage awarded university contracts, delivery milestones, acceptance records, variations, and vendor performance."
        actions={
          canManage && (
            <Button variant="accent" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create Contract from Award
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Contracts" value={contracts.length} icon={<FileSignature className="h-4.5 w-4.5" />} tone="navy" />
        <StatCard label="Active Delivery" value={contracts.filter((c) => c.status === 'ACTIVE').length} icon={<CheckCircle2 className="h-4.5 w-4.5" />} tone="teal" />
        <StatCard label="Completed" value={contracts.filter((c) => c.status === 'COMPLETED').length} icon={<CheckCircle2 className="h-4.5 w-4.5" />} tone="emerald" />
        <StatCard label="Disputed / Var." value={contracts.filter((c) => ['DISPUTED', 'VARIATION_PENDING'].includes(c.status)).length} icon={<FileSignature className="h-4.5 w-4.5" />} tone="amber" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <Input
          placeholder="Search contract number, vendor, or tender..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder="All Contract Statuses"
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'COMPLETED', label: 'Completed' },
            { value: 'DISPUTED', label: 'Disputed' },
            { value: 'TERMINATED', label: 'Terminated' },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={contracts}
          columns={columns}
          keyExtractor={(c) => c.id}
          loading={isLoading}
          onRowClick={(c) => navigate(`/contracts/${c.id}`)}
          mobileCard={(c) => (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-semibold text-navy-900">{c.contractNumber}</span>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-sm font-semibold text-slate-900">{c.tenderTitle}</p>
              <p className="text-xs text-slate-500">{c.vendorName} · {c.milestoneProgressPercent}% complete</p>
            </div>
          )}
        />
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Contract from Awarded Tender"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={!awardId || termsSummary.trim().length < 10} loading={createMut.isPending} onClick={() => createMut.mutate()}>
              Create Contract
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Contract Number" required value={contractNumber} onChange={(e) => setContractNumber(e.target.value)} />
          <Select
            label="Source Awarded Tender"
            required
            placeholder="Select an authorized award"
            value={awardId}
            onChange={(e) => setAwardId(e.target.value)}
            options={(awardsRes?.data || []).map((a) => ({
              value: a.id,
              label: `${a.awardReference} — ${a.tenderTitle} (${a.winningVendorName})`,
            }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <Textarea label="Contract Terms & Delivery Scope" required rows={3} value={termsSummary} onChange={(e) => setTermsSummary(e.target.value)} />
        </div>
      </Modal>
    </PageTransition>
  );
}

export function ContractDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<'milestones' | 'documents' | 'variations' | 'performance'>('milestones');
  const [msOpen, setMsOpen] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msDue, setMsDue] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [msAmt, setMsAmt] = useState('');

  const [acceptTarget, setAcceptTarget] = useState<string | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);

  const [varType, setVarType] = useState<'EXTENSION' | 'SCOPE_VARIATION' | 'DISPUTE' | 'TERMINATION'>('EXTENSION');
  const [varSummary, setVarSummary] = useState('');
  const [varReason, setVarReason] = useState('');

  const [qRating, setQRating] = useState(5);
  const [tRating, setTRating] = useState(5);
  const [cRating, setCRating] = useState(5);
  const [perfComments, setPerfComments] = useState('');

  const { data: contract, isLoading, isError, refetch } = useQuery({
    queryKey: ['contract-detail', id],
    queryFn: () => api.contracts.getById(id),
    enabled: Boolean(id),
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['contract-detail', id] });
    void qc.invalidateQueries({ queryKey: ['contracts'] });
  };

  const addMsMut = useMutation({
    mutationFn: () => api.contracts.addMilestone(id, { title: msTitle, description: msDesc, dueDate: msDue, paymentTrackingAmount: msAmt || undefined }),
    onSuccess: () => {
      setMsOpen(false);
      setMsTitle('');
      setMsDesc('');
      refresh();
      toast({ tone: 'success', title: 'Milestone Added', description: 'Delivery milestone scheduled.' });
    },
  });

  const acceptMsMut = useMutation({
    mutationFn: ({ msId, notes }: { msId: string; notes: string }) => api.contracts.acceptMilestone(id, msId, notes),
    onSuccess: () => {
      setAcceptTarget(null);
      refresh();
      toast({ tone: 'success', title: 'Deliverable Accepted', description: 'Acceptance record saved and progress updated.' });
    },
  });

  const variationMut = useMutation({
    mutationFn: () => api.contracts.recordVariation(id, { type: varType, summary: varSummary, reason: varReason }),
    onSuccess: () => {
      setVarSummary('');
      setVarReason('');
      refresh();
      toast({ tone: 'warning', title: 'Contract Variation Logged', description: 'Audit trail updated.' });
    },
  });

  const perfMut = useMutation({
    mutationFn: () => api.contracts.submitPerformanceReview(id, { qualityRating: qRating, timelinessRating: tRating, complianceRating: cRating, comments: perfComments }),
    onSuccess: () => {
      refresh();
      toast({ tone: 'success', title: 'Performance Review Recorded' });
    },
  });

  const completeMut = useMutation({
    mutationFn: (reason: string) => api.contracts.complete(id, reason),
    onSuccess: () => {
      setCompleteOpen(false);
      refresh();
      toast({ tone: 'success', title: 'Contract Completed', description: 'Contract formally closed.' });
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !contract) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`${contract.contractNumber} — ${contract.tenderTitle}`}
        description={`Vendor: ${contract.vendorName} · Department: ${contract.departmentName} · Ref: ${contract.tenderReference}`}
        badge={<StatusBadge status={contract.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/contracts"><Button variant="outline" size="sm">All Contracts</Button></Link>
            {contract.status === 'ACTIVE' && (
              <Button variant="accent" size="sm" onClick={() => setCompleteOpen(true)}>
                Mark Contract Complete
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4"><p className="text-xs text-slate-500">Contract Amount</p><p className="text-lg font-bold text-navy-900 mt-1 tabular-nums">{formatCurrency(contract.contractAmount, contract.currency)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Contract Term</p><p className="text-xs font-bold text-slate-900 mt-1">{formatDate(contract.startDate)} → {formatDate(contract.endDate)}</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Milestone Completion</p><p className="text-lg font-bold text-teal-700 mt-1 tabular-nums">{contract.milestoneProgressPercent}%</p></Card>
        <Card className="p-4"><p className="text-xs text-slate-500">Payment Scope</p><p className="text-xs font-medium text-slate-700 mt-1">Tracking info only (no payment processing)</p></Card>
      </div>

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'milestones', label: 'Milestones & Deliverables', count: contract.milestones.length },
          { id: 'documents', label: 'Contract Documents', count: contract.documents.length },
          { id: 'variations', label: 'Variations / Disputes', count: contract.variations.length },
          { id: 'performance', label: 'Vendor Performance Review' },
        ]}
      />

      {tab === 'milestones' && (
        <Card>
          <CardHeader
            title="Delivery Milestones & Acceptance Records"
            action={
              contract.status === 'ACTIVE' && (
                <Button size="xs" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setMsOpen(true)}>
                  Add Milestone
                </Button>
              )
            }
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {contract.milestones.map((ms) => (
              <div key={ms.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{ms.title}</p>
                    <StatusBadge status={ms.deliverableStatus} />
                  </div>
                  <p className="text-xs text-slate-600">{ms.description}</p>
                  <p className="text-[11px] text-slate-500">
                    Due: {formatDate(ms.dueDate)}
                    {ms.paymentTrackingAmount ? ` · Payment Tracking Ref: ${formatCurrency(ms.paymentTrackingAmount, contract.currency)}` : ''}
                    {ms.acceptedAt ? ` · Accepted by ${ms.acceptedByName} on ${formatDate(ms.acceptedAt)}` : ''}
                  </p>
                </div>
                {ms.deliverableStatus !== 'ACCEPTED' && contract.status === 'ACTIVE' && (
                  <Button size="xs" variant="accent" onClick={() => setAcceptTarget(ms.id)}>
                    Record Acceptance
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'documents' && (
        <Card>
          <CardHeader title="Signed Contract & Related Documents" />
          <CardContent className="space-y-4">
            <FileUploadDropzone
              label="Upload Signed Contract or Acceptance Certificate"
              existingFiles={contract.documents}
              onUploadFile={async (file, onProgress) => {
                const doc = await api.documents.uploadFile(
                  file,
                  { relatedEntityType: 'CONTRACT', relatedEntityId: contract.id, documentType: 'SIGNED_CONTRACT', accessScope: 'INTERNAL_PROCUREMENT' },
                  onProgress,
                );
                toast({ tone: 'success', title: 'Contract Document Uploaded' });
                return { id: doc.id, fileName: doc.fileName };
              }}
            />
          </CardContent>
        </Card>
      )}

      {tab === 'variations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Record Variation, Extension, Dispute, or Termination" />
            <CardContent className="space-y-4">
              <Select
                label="Record Type"
                value={varType}
                onChange={(e) => setVarType(e.target.value as typeof varType)}
                options={[
                  { value: 'EXTENSION', label: 'Schedule Extension' },
                  { value: 'SCOPE_VARIATION', label: 'Scope Variation' },
                  { value: 'DISPUTE', label: 'Formal Dispute Notice' },
                  { value: 'TERMINATION', label: 'Contract Termination' },
                ]}
              />
              <Input label="Summary" value={varSummary} onChange={(e) => setVarSummary(e.target.value)} />
              <Textarea label="Mandatory Audit Reason" rows={3} value={varReason} onChange={(e) => setVarReason(e.target.value)} />
              <Button variant="primary" disabled={!varSummary.trim() || varReason.trim().length < 8} loading={variationMut.isPending} onClick={() => variationMut.mutate()}>
                Record in Contract Log
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title={`Recorded Variations & Notices (${contract.variations.length})`} />
            <CardContent className="space-y-3">
              {contract.variations.length === 0 ? (
                <p className="text-xs text-slate-500">No variations or disputes recorded.</p>
              ) : (
                contract.variations.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1">
                    <div className="flex justify-between">
                      <Badge tone={v.type === 'TERMINATION' || v.type === 'DISPUTE' ? 'rose' : 'amber'}>{v.type}</Badge>
                      <span className="text-slate-500">{formatDate(v.recordedAt)}</span>
                    </div>
                    <p className="font-semibold text-slate-900">{v.summary}</p>
                    <p className="text-slate-600">{v.reason}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'performance' && (
        <Card className="max-w-2xl">
          <CardHeader title="Post-Delivery Vendor Performance Review" />
          <CardContent className="space-y-4">
            {contract.performanceReview ? (
              <div className="space-y-3 text-xs">
                <InlineBanner tone="success" message={`Overall Score: ${contract.performanceReview.overallScore}/5.0 — Reviewed by ${contract.performanceReview.reviewedByName}`} />
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border p-3"><p className="text-slate-500">Quality</p><p className="text-lg font-bold text-navy-900">{contract.performanceReview.qualityRating}/5</p></div>
                  <div className="rounded-lg border p-3"><p className="text-slate-500">Timeliness</p><p className="text-lg font-bold text-navy-900">{contract.performanceReview.timelinessRating}/5</p></div>
                  <div className="rounded-lg border p-3"><p className="text-slate-500">Compliance</p><p className="text-lg font-bold text-navy-900">{contract.performanceReview.complianceRating}/5</p></div>
                </div>
                <p className="text-slate-700">{contract.performanceReview.comments}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <Input label="Quality (1-5)" type="number" min={1} max={5} value={qRating} onChange={(e) => setQRating(Number(e.target.value))} />
                  <Input label="Timeliness (1-5)" type="number" min={1} max={5} value={tRating} onChange={(e) => setTRating(Number(e.target.value))} />
                  <Input label="Compliance (1-5)" type="number" min={1} max={5} value={cRating} onChange={(e) => setCRating(Number(e.target.value))} />
                </div>
                <Textarea label="Performance Evaluation Comments" rows={3} value={perfComments} onChange={(e) => setPerfComments(e.target.value)} />
                <Button variant="primary" leftIcon={<Star className="h-4 w-4" />} loading={perfMut.isPending} disabled={perfComments.trim().length < 10} onClick={() => perfMut.mutate()}>
                  Submit Performance Review
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Modal
        open={msOpen}
        onClose={() => setMsOpen(false)}
        title="Add Contract Milestone"
        footer={
          <>
            <Button variant="outline" onClick={() => setMsOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={!msTitle.trim()} loading={addMsMut.isPending} onClick={() => addMsMut.mutate()}>Save Milestone</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Milestone Title" required value={msTitle} onChange={(e) => setMsTitle(e.target.value)} />
          <Textarea label="Deliverable Description" rows={2} value={msDesc} onChange={(e) => setMsDesc(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Due Date" type="date" value={msDue} onChange={(e) => setMsDue(e.target.value)} />
            <Input label="Tracking Amount (Optional)" placeholder="50000.00" value={msAmt} onChange={(e) => setMsAmt(e.target.value)} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={acceptTarget !== null}
        onClose={() => setAcceptTarget(null)}
        requireReason
        reasonLabel="Delivery Acceptance Notes"
        loading={acceptMsMut.isPending}
        title="Accept Milestone Deliverable"
        description="Confirm that the supplier delivered all required milestone items according to contract specifications."
        confirmLabel="Confirm Acceptance"
        onConfirm={async (notes) => {
          if (acceptTarget && notes) await acceptMsMut.mutateAsync({ msId: acceptTarget, notes });
        }}
      />

      <ConfirmDialog
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        requireReason
        reasonLabel="Completion Sign-Off Notes"
        loading={completeMut.isPending}
        title="Mark Contract as Completed"
        description="Confirm all deliverables are accepted and close this contract lifecycle."
        confirmLabel="Complete Contract"
        onConfirm={async (reason) => {
          if (reason) await completeMut.mutateAsync(reason);
        }}
      />
    </PageTransition>
  );
}
