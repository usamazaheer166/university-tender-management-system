import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileEdit,
  FilePlus2,
  Inbox,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import type { DocumentItem, ProcurementRequest } from '@utms/shared-types';
import { procurementRequestSchema, type ProcurementRequestFormValues } from '@utms/validation';
import { api } from '@/services/adapters';
import { useAuth } from '@/context/AuthContext';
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
  FileUploadDropzone,
  InlineBanner,
  Input,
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
import { formatCurrency, formatDate } from '@/lib/utils';

const REQUEST_WORKFLOW_STEPS = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'CONVERTED_TO_TENDER',
];

export function DepartmentDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dept-requests-dashboard'],
    queryFn: () => api.procurement.list({ pageSize: 50 }),
  });

  if (isLoading) return <PageSkeleton />;
  const reqs = data?.data || [];
  const count = (s: string) => reqs.filter((r) => r.status === s).length;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Department Representative Workspace"
        description={`Manage procurement requests for ${user?.departmentName || 'your academic department'}.`}
        actions={
          <Link to="/department/requests/new">
            <Button variant="accent" leftIcon={<Plus className="h-4 w-4" />}>
              Create Procurement Request
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        <StatCard label="Total Requests" value={reqs.length} icon={<Inbox className="h-4.5 w-4.5" />} tone="navy" />
        <StatCard label="Drafts" value={count('DRAFT')} icon={<FileEdit className="h-4.5 w-4.5" />} tone="blue" />
        <StatCard label="Submitted" value={count('SUBMITTED') + count('RESUBMITTED')} icon={<Send className="h-4.5 w-4.5" />} tone="teal" />
        <StatCard label="Under Review" value={count('UNDER_REVIEW')} icon={<Clock className="h-4.5 w-4.5" />} tone="amber" />
        <StatCard label="Changes Req." value={count('CHANGES_REQUESTED')} icon={<RefreshCw className="h-4.5 w-4.5" />} tone="amber" />
        <StatCard label="Approved" value={count('APPROVED') + count('CONVERTED_TO_TENDER')} icon={<CheckCircle2 className="h-4.5 w-4.5" />} tone="emerald" />
        <StatCard label="Rejected" value={count('REJECTED')} icon={<XCircle className="h-4.5 w-4.5" />} tone="rose" />
      </div>

      {count('CHANGES_REQUESTED') > 0 && (
        <InlineBanner
          tone="warning"
          title="Action Required on Returned Requests"
          message="Procurement requested clarifications or additional documentation on one or more requests. Review comments and resubmit."
          action={
            <Link to="/department/requests?status=CHANGES_REQUESTED">
              <Button size="xs" variant="outline">Review Returned Requests</Button>
            </Link>
          }
        />
      )}

      <Card>
        <CardHeader
          title="Recently Updated Requests"
          description="Track status progress, reviewer feedback, and tender conversion."
          action={
            <Link to="/department/requests">
              <Button size="xs" variant="outline">View All Requests</Button>
            </Link>
          }
        />
        <CardContent className="divide-y divide-slate-100 p-0">
          {reqs.slice(0, 6).map((req) => (
            <Link
              key={req.id}
              to={`/department/requests/${req.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-900">{req.referenceNumber}</span>
                  <StatusBadge status={req.status} />
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">{req.title}</p>
                <p className="text-xs text-slate-500">
                  Required by {formatDate(req.requiredByDate)} · Est. {formatCurrency(req.estimatedBudget, req.currency)}
                </p>
              </div>
              <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1 shrink-0">
                Inspect <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function CreateProcurementRequestPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [attachments, setAttachments] = useState<DocumentItem[]>([]);
  const [submitMode, setSubmitMode] = useState<'DRAFT' | 'SUBMITTED'>('SUBMITTED');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.departments.listCategories(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProcurementRequestFormValues>({
    resolver: zodResolver(procurementRequestSchema),
    defaultValues: {
      quantity: 1,
      unit: 'Units',
      requiredByDate: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
    },
  });

  const onSubmit = async (values: ProcurementRequestFormValues) => {
    const created = await api.procurement.create({
      ...values,
      status: submitMode,
      attachments,
    });
    void qc.invalidateQueries({ queryKey: ['dept-requests-dashboard'] });
    void qc.invalidateQueries({ queryKey: ['procurement-requests'] });
    toast({
      tone: 'success',
      title: submitMode === 'SUBMITTED' ? 'Request Submitted' : 'Draft Saved',
      description: `${created.referenceNumber} has been ${submitMode === 'SUBMITTED' ? 'sent to Procurement Office for review' : 'saved as a draft'}.`,
    });
    navigate(`/department/requests/${created.id}`);
  };

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Create Procurement Request"
        description="Submit department requirements, justification, technical specifications, and budget estimate to Central Procurement."
        actions={
          <Link to="/department/requests">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to My Requests
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Request Title"
                placeholder="e.g., Confocal Laser Scanning Microscope"
                required
                error={errors.title?.message}
                {...register('title')}
              />
              <Select
                label="Procurement Category"
                required
                placeholder="Select category"
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                error={errors.categoryId?.message}
                {...register('categoryId')}
              />
            </div>

            <Textarea
              label="Academic / Operational Justification"
              placeholder="Explain why this purchase is required, grant/department alignment, and impact..."
              required
              rows={3}
              error={errors.justification?.message}
              {...register('justification')}
            />

            <Textarea
              label="Detailed Description & Scope"
              placeholder="Describe deliverables, installation, training, and warranty expectations..."
              required
              rows={3}
              error={errors.description?.message}
              {...register('description')}
            />

            <Textarea
              label="Vendor-Neutral Technical Specifications"
              placeholder="List objective performance parameters, certifications, and standards..."
              required
              rows={4}
              error={errors.specifications?.message}
              {...register('specifications')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                label="Quantity"
                type="number"
                min={1}
                required
                error={errors.quantity?.message}
                {...register('quantity')}
              />
              <Input
                label="Unit of Measure"
                placeholder="Units / Lot / System"
                required
                error={errors.unit?.message}
                {...register('unit')}
              />
              <Input
                label="Estimated Budget (USD)"
                placeholder="125000.00"
                required
                hint="Decimal value (e.g., 50000.00)"
                error={errors.estimatedBudget?.message}
                {...register('estimatedBudget')}
              />
              <Input
                label="Required-By Date"
                type="date"
                required
                error={errors.requiredByDate?.message}
                {...register('requiredByDate')}
              />
            </div>

            <FileUploadDropzone
              label="Specification Sheets & Budget Clearance Attachments"
              existingFiles={attachments}
              onUploadFile={async (file, onProgress) => {
                const doc = await api.documents.uploadFile(
                  file,
                  {
                    relatedEntityType: 'PROCUREMENT_REQUEST',
                    relatedEntityId: 'draft',
                    documentType: 'TECHNICAL_SPECIFICATION',
                    accessScope: 'INTERNAL_PROCUREMENT',
                  },
                  onProgress,
                );
                setAttachments((prev) => [...prev, doc]);
                return { id: doc.id, fileName: doc.fileName };
              }}
              onRemove={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
            />

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
              <Button
                type="submit"
                variant="outline"
                loading={isSubmitting && submitMode === 'DRAFT'}
                onClick={() => setSubmitMode('DRAFT')}
                leftIcon={<FilePlus2 className="h-4 w-4" />}
              >
                Save as Draft
              </Button>
              <Button
                type="submit"
                variant="accent"
                loading={isSubmitting && submitMode === 'SUBMITTED'}
                onClick={() => setSubmitMode('SUBMITTED')}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Validate & Submit for Review
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function MyRequestsPage({ mode = 'department' }: { mode?: 'department' | 'procurement' }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['procurement-requests', { search, status, page }],
    queryFn: () =>
      api.procurement.list({
        search: search || undefined,
        status: status || undefined,
        page,
        pageSize: 10,
      }),
  });

  const detailPrefix = mode === 'procurement' ? '/procurement/requests' : '/department/requests';

  const columns: ColumnDef<ProcurementRequest>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => <span className="font-mono text-xs font-semibold text-navy-900">{r.referenceNumber}</span>,
    },
    {
      key: 'title',
      header: 'Request & Department',
      render: (r) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">{r.departmentName} · {r.requesterName}</p>
        </div>
      ),
    },
    {
      key: 'budget',
      header: 'Est. Budget',
      align: 'right',
      render: (r) => <span className="font-semibold tabular-nums">{formatCurrency(r.estimatedBudget, r.currency)}</span>,
    },
    {
      key: 'requiredBy',
      header: 'Required By',
      render: (r) => <span className="text-xs tabular-nums">{formatDate(r.requiredByDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (r) => (
        <Button size="xs" variant="outline" onClick={() => navigate(`${detailPrefix}/${r.id}`)}>
          {mode === 'procurement' ? 'Review' : 'Details'}
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={mode === 'procurement' ? 'Procurement Request Inbox' : 'My Procurement Requests'}
        description={
          mode === 'procurement'
            ? 'Review incoming department requests, request clarifications, approve/reject, or convert approved requests into tender drafts.'
            : 'Track all procurement requests submitted by your department and respond to Procurement Officer feedback.'
        }
        actions={
          mode === 'department' && (
            <Link to="/department/requests/new">
              <Button variant="accent" leftIcon={<Plus className="h-4 w-4" />}>
                New Request
              </Button>
            </Link>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: 'All', val: '' },
          { label: 'Submitted / Review', val: 'UNDER_REVIEW' },
          { label: 'Changes Requested', val: 'CHANGES_REQUESTED' },
          { label: 'Approved', val: 'APPROVED' },
          { label: 'Converted', val: 'CONVERTED_TO_TENDER' },
          { label: 'Rejected', val: 'REJECTED' },
        ].map((chip) => (
          <Button
            key={chip.label}
            size="xs"
            variant={status === chip.val ? 'primary' : 'outline'}
            onClick={() => { setStatus(chip.val); setPage(1); }}
          >
            {chip.label}
          </Button>
        ))}
      </div>

      <div className="max-w-md">
        <Input
          placeholder="Search by reference, title, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(r) => r.id}
          loading={isLoading}
          onRowClick={(r) => navigate(`${detailPrefix}/${r.id}`)}
          pagination={data?.pagination ? { ...data.pagination, onPageChange: setPage } : undefined}
          mobileCard={(r) => (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-navy-900">{r.referenceNumber}</span>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-sm font-semibold text-slate-900">{r.title}</p>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{formatCurrency(r.estimatedBudget, r.currency)}</span>
                <span>Due {formatDate(r.requiredByDate)}</span>
              </div>
            </div>
          )}
        />
      )}
    </PageTransition>
  );
}

export function RequestDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { hasRole } = useAuth();
  const { toast } = useToast();
  const [commentText, setCommentText] = useState('');
  const [dialogAction, setDialogAction] = useState<'approve' | 'reject' | 'changes' | null>(null);

  const { data: req, isLoading, isError, refetch } = useQuery({
    queryKey: ['procurement-request', id],
    queryFn: () => api.procurement.getById(id),
    enabled: Boolean(id),
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['procurement-request', id] });
    void qc.invalidateQueries({ queryKey: ['procurement-requests'] });
  };

  const submitMut = useMutation({
    mutationFn: () => api.procurement.submit(id),
    onSuccess: () => {
      refresh();
      toast({ tone: 'success', title: 'Request Submitted', description: 'Sent to Procurement Officer inbox.' });
    },
  });

  const decisionMut = useMutation({
    mutationFn: async ({ action, reason }: { action: 'approve' | 'reject' | 'changes'; reason: string }) => {
      if (action === 'approve') return api.procurement.approve(id, reason);
      if (action === 'reject') return api.procurement.reject(id, reason);
      return api.procurement.requestChanges(id, reason);
    },
    onSuccess: () => {
      setDialogAction(null);
      refresh();
      toast({ tone: 'success', title: 'Decision Recorded', description: 'Request status updated and logged.' });
    },
  });

  const commentMut = useMutation({
    mutationFn: () => api.procurement.addComment(id, commentText.trim()),
    onSuccess: () => {
      setCommentText('');
      refresh();
    },
  });

  const convertMut = useMutation({
    mutationFn: () => api.procurement.convertToTender(id),
    onSuccess: (tender) => {
      refresh();
      toast({
        tone: 'success',
        title: 'Converted to Tender Draft',
        description: `Created ${tender.referenceNumber}. Opening Tender Wizard.`,
      });
      navigate(`/procurement/tenders/${tender.id}`);
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !req) return <ErrorState onRetry={() => void refetch()} />;

  const isProcurement = hasRole('PROCUREMENT_OFFICER', 'SUPER_ADMIN');
  const canReview = isProcurement && ['SUBMITTED', 'UNDER_REVIEW', 'RESUBMITTED'].includes(req.status);
  const canConvert = isProcurement && req.status === 'APPROVED';
  const canResubmit = !isProcurement && ['DRAFT', 'CHANGES_REQUESTED'].includes(req.status);

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={req.title}
        description={`${req.referenceNumber} · ${req.departmentName} · Requested by ${req.requesterName}`}
        badge={<StatusBadge status={req.status} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canResubmit && (
              <Button variant="accent" loading={submitMut.isPending} onClick={() => submitMut.mutate()}>
                {req.status === 'CHANGES_REQUESTED' ? 'Resubmit with Revisions' : 'Submit for Review'}
              </Button>
            )}
            {canReview && (
              <>
                <Button variant="accent" size="sm" onClick={() => setDialogAction('approve')}>Approve</Button>
                <Button variant="outline" size="sm" onClick={() => setDialogAction('changes')}>Request Changes</Button>
                <Button variant="danger" size="sm" onClick={() => setDialogAction('reject')}>Reject</Button>
              </>
            )}
            {canConvert && (
              <Button variant="primary" loading={convertMut.isPending} onClick={() => convertMut.mutate()}>
                Convert Approved Request to Tender Draft
              </Button>
            )}
            {req.convertedTenderId && (
              <Link to={`/procurement/tenders/${req.convertedTenderId}`}>
                <Button variant="subtle" size="sm">Open Tender {req.convertedTenderRef}</Button>
              </Link>
            )}
          </div>
        }
      />

      <Card>
        <CardHeader title="Procurement Request Lifecycle" />
        <CardContent>
          <WorkflowStepper steps={REQUEST_WORKFLOW_STEPS} currentStatus={req.status} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Request Details & Specifications" />
            <CardContent className="space-y-4 text-sm text-slate-700">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200/70 text-xs">
                <div>
                  <p className="text-slate-500">Quantity</p>
                  <p className="font-bold text-slate-900 mt-0.5">{req.quantity} {req.unit}</p>
                </div>
                <div>
                  <p className="text-slate-500">Estimated Budget</p>
                  <p className="font-bold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(req.estimatedBudget, req.currency)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Required By</p>
                  <p className="font-bold text-slate-900 mt-0.5">{formatDate(req.requiredByDate)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Category</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{req.categoryName || 'General'}</p>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Justification</h3>
                <p className="leading-relaxed">{req.justification}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Description</h3>
                <p className="leading-relaxed">{req.description}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Specifications</h3>
                <p className="leading-relaxed">{req.specifications}</p>
              </div>
            </CardContent>
          </Card>

          {/* Discussion / Comments */}
          <Card>
            <CardHeader title={`Comments & Clarifications (${req.comments.length})`} />
            <CardContent className="space-y-4">
              {req.comments.length === 0 ? (
                <p className="text-xs text-slate-500">No comments added yet.</p>
              ) : (
                <div className="space-y-3">
                  {req.comments.map((cm) => (
                    <div key={cm.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5 text-teal-600" />
                          {cm.authorName}
                        </span>
                        <span className="text-[11px] text-slate-500">{formatDate(cm.createdAt, true)}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{cm.message}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Input
                  placeholder="Add an internal comment or clarification note..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <Button
                  variant="primary"
                  disabled={commentText.trim().length < 2}
                  loading={commentMut.isPending}
                  onClick={() => commentMut.mutate()}
                >
                  Post
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Status History Timeline" />
            <CardContent>
              <ActivityTimeline events={req.timeline} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader title={`Attachments (${req.attachments.length})`} />
            <CardContent className="space-y-2">
              {req.attachments.length === 0 ? (
                <p className="text-xs text-slate-500">No attachments provided.</p>
              ) : (
                req.attachments.map((att) => (
                  <div key={att.id} className="rounded-lg border border-slate-200 px-3 py-2 text-xs flex justify-between">
                    <span className="truncate font-medium text-slate-800">{att.fileName}</span>
                    <Badge tone="slate">v{att.version}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={dialogAction !== null}
        onClose={() => setDialogAction(null)}
        destructive={dialogAction === 'reject'}
        requireReason
        loading={decisionMut.isPending}
        title={
          dialogAction === 'approve'
            ? 'Approve Procurement Request'
            : dialogAction === 'reject'
            ? 'Reject Procurement Request'
            : 'Request Changes from Department'
        }
        description={
          dialogAction === 'approve'
            ? 'Approving allows converting this request into a competitive university tender draft.'
            : dialogAction === 'reject'
            ? 'Rejection closes this request and notifies the department representative.'
            : 'Return this request to the department with clear instructions on what needs revision.'
        }
        confirmLabel={
          dialogAction === 'approve' ? 'Approve Request' : dialogAction === 'reject' ? 'Reject Request' : 'Send Back for Changes'
        }
        onConfirm={async (reason) => {
          if (dialogAction && reason) {
            await decisionMut.mutateAsync({ action: dialogAction, reason });
          }
        }}
      />
    </PageTransition>
  );
}
