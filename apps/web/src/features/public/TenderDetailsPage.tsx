import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  HelpCircle,
  Lock,
} from 'lucide-react';
import { api } from '@/services/adapters';
import { useAuth } from '@/context/AuthContext';
import {
  ActivityTimeline,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ErrorState,
  InlineBanner,
  PageSkeleton,
  PageTransition,
  StatusBadge,
  WorkflowStepper,
  useToast,
} from '@/components/ui';
import {
  formatDate,
  formatDeadlineCountdown,
  formatFileSize,
  humanizeEnum,
} from '@/lib/utils';

const TENDER_STEPS = [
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

export function TenderDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const { toast } = useToast();

  const { data: tender, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['tender-detail', id],
    queryFn: () => api.tenders.getById(id),
    enabled: Boolean(id),
  });

  const handleDownload = async (docId: string, fileName: string) => {
    try {
      const signed = await api.documents.getSignedDownloadUrl(docId);
      toast({
        tone: 'success',
        title: 'Authorized Document Ready',
        description: `Short-lived signed link issued for ${fileName} (expires in ${signed.expiresInSeconds}s).`,
      });
    } catch (err) {
      toast({
        tone: 'error',
        title: 'Download Denied',
        description: err instanceof Error ? err.message : 'Unable to authorize document download.',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <PageSkeleton />
      </div>
    );
  }

  if (isError || !tender) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <ErrorState
          message={error instanceof Error ? error.message : 'Tender notice could not be found.'}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const countdown = formatDeadlineCountdown(tender.submissionDeadline);
  const canBid = tender.status === 'OPEN' && !countdown.isExpired;

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/tenders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Tender Notices
      </Link>

      {/* Header Banner */}
      <div className="rounded-2xl bg-navy-950 text-white p-6 sm:p-8 border border-white/10">
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <span className="font-mono text-xs font-bold bg-white/10 text-teal-300 px-3 py-1 rounded-md">
            {tender.referenceNumber}
          </span>
          <StatusBadge status={tender.status} />
          <Badge tone="navy" className="bg-white/10 text-slate-200 border-white/15">
            {humanizeEnum(tender.procurementType)}
          </Badge>
          {tender.twoEnvelopeEnabled && (
            <Badge tone="teal" className="bg-teal-500/20 text-teal-200 border-teal-400/30">
              Two-Envelope Sealed Bid
            </Badge>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {tender.title}
        </h1>
        <p className="text-sm text-slate-300 mt-3 max-w-3xl leading-relaxed">{tender.description}</p>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-400">Department</p>
            <p className="text-xs font-semibold text-white mt-1">{tender.departmentName}</p>
          </div>
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-400">Category</p>
            <p className="text-xs font-semibold text-white mt-1">{tender.categoryName}</p>
          </div>
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-400">Clarification Deadline</p>
            <p className="text-xs font-semibold text-white mt-1 tabular-nums">
              {formatDate(tender.clarificationDeadline, true)}
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.06] border border-teal-400/30 p-3.5">
            <p className="text-[11px] text-teal-300 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Submission Deadline
            </p>
            <p className="text-xs font-bold text-white mt-1 tabular-nums">
              {formatDate(tender.submissionDeadline, true)}
            </p>
            <p className="text-[11px] text-teal-300 mt-0.5">{countdown.label}</p>
          </div>
        </div>
      </div>

      {/* Workflow Stage */}
      <Card>
        <CardHeader title="Procurement Lifecycle Stage" description="Status transitions are governed by backend institutional workflow rules." />
        <CardContent>
          <WorkflowStepper steps={TENDER_STEPS} currentStatus={tender.status} />
        </CardContent>
      </Card>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Scope & Technical Specs */}
          <Card>
            <CardHeader title="Scope of Work & Technical Specifications" />
            <CardContent className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Scope of Work
                </h3>
                <p>{tender.scopeOfWork}</p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Technical Specifications
                </h3>
                <p>{tender.technicalSpecifications}</p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Submission Instructions
                </h3>
                <p>{tender.submissionInstructions}</p>
              </div>
            </CardContent>
          </Card>

          {/* Line Items & Quantities */}
          {tender.lineItems.length > 0 && (
            <Card>
              <CardHeader title="Quantities & Schedule of Line Items" />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Description & Specification</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3">Unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tender.lineItems.map((li) => (
                      <tr key={li.id}>
                        <td className="px-4 py-3 font-mono font-semibold text-navy-900">{li.itemNumber}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{li.description}</p>
                          <p className="text-slate-500 mt-0.5">{li.specification}</p>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{li.quantity}</td>
                        <td className="px-4 py-3 text-slate-600">{li.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Eligibility & Required Documents */}
          <Card>
            <CardHeader title="Eligibility Requirements & Mandatory Bid Documents" />
            <CardContent className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Vendor Eligibility Criteria
                </h3>
                <ul className="space-y-2">
                  {tender.eligibilityRequirements.map((req) => (
                    <li key={req} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {tender.requiredDocuments.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Required Bid Attachments
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {tender.requiredDocuments.map((doc) => (
                      <div key={doc.code} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800">{doc.label}</span>
                        <Badge tone={doc.envelope === 'FINANCIAL' ? 'amber' : 'navy'}>
                          {doc.envelope}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Amendments & Clarifications */}
          {(tender.amendments.length > 0 || tender.clarifications.length > 0) && (
            <Card>
              <CardHeader title="Published Amendments & Public Clarifications" />
              <CardContent className="space-y-5">
                {tender.amendments.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Official Amendments ({tender.amendments.length})
                    </h3>
                    {tender.amendments.map((amd) => (
                      <div key={amd.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900">
                            Amendment #{amd.amendmentNumber}: {amd.title}
                          </span>
                          <span className="text-[11px] text-amber-700">{formatDate(amd.publishedAt)}</span>
                        </div>
                        <p className="text-xs text-slate-700">{amd.summary}</p>
                        <p className="text-[11px] text-slate-600">
                          <strong>Reason:</strong> {amd.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {tender.clarifications.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Public Clarification Q&A
                    </h3>
                    {tender.clarifications.map((c) => (
                      <div key={c.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                        <p className="text-xs font-semibold text-navy-900 flex items-start gap-2">
                          <HelpCircle className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                          <span>Q: {c.question}</span>
                        </p>
                        <p className="text-xs text-slate-700 pl-6 leading-relaxed">
                          <strong>A:</strong> {c.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          {/* Vendor Participation CTA */}
          <Card className="border-teal-200/80">
            <CardHeader title="Supplier Participation" />
            <CardContent className="space-y-4">
              {canBid ? (
                hasRole('VENDOR') ? (
                  <>
                    <InlineBanner
                      tone="success"
                      message={
                        tender.vendorEligibility?.isEligible
                          ? 'Your verified supplier account is eligible to prepare a bid for this tender.'
                          : 'Check your backend eligibility requirements before starting a draft.'
                      }
                    />
                    <Button
                      variant="accent"
                      className="w-full"
                      onClick={() => navigate(`/vendor/bids/workspace/${tender.id}`)}
                    >
                      Open Bid Workspace
                    </Button>
                  </>
                ) : user ? (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    You are signed in as a university staff member ({humanizeEnum(user.roles[0])}). Only verified Vendor accounts can submit bids.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Sign in with your verified supplier account or register your company to prepare and submit a sealed electronic bid.
                    </p>
                    <div className="flex flex-col gap-2">
                      <Link to="/login">
                        <Button variant="primary" className="w-full">
                          Vendor Sign In to Bid
                        </Button>
                      </Link>
                      <Link to="/register">
                        <Button variant="outline" className="w-full">
                          Register as Supplier
                        </Button>
                      </Link>
                    </div>
                  </>
                )
              ) : (
                <InlineBanner
                  tone="warning"
                  message="This tender is no longer accepting new bid submissions."
                />
              )}

              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 flex items-start gap-2 text-[11px] text-slate-600">
                <Lock className="h-3.5 w-3.5 text-navy-700 shrink-0 mt-0.5" />
                <span>
                  Bid confidentiality is strictly enforced. No competitor bid details or prices are disclosed on public notices.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Schedule & Evaluation Method */}
          <Card>
            <CardHeader title="Key Dates & Evaluation" />
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Evaluation Method</span>
                <span className="font-semibold text-slate-900 text-right">
                  {humanizeEnum(tender.evaluationMethod)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Published Date</span>
                <span className="font-medium tabular-nums">{formatDate(tender.publicationDate)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Clarification Cutoff</span>
                <span className="font-medium tabular-nums">{formatDate(tender.clarificationDeadline)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Submission Deadline</span>
                <span className="font-semibold text-navy-900 tabular-nums">
                  {formatDate(tender.submissionDeadline, true)}
                </span>
              </div>
              {tender.openingSchedule && (
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Public Opening Schedule</span>
                  <span className="font-medium tabular-nums">{formatDate(tender.openingSchedule, true)}</span>
                </div>
              )}
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Bid Validity Period</span>
                <span className="font-medium">{tender.validityPeriodDays} days</span>
              </div>
            </CardContent>
          </Card>

          {/* Public Attachments */}
          <Card>
            <CardHeader title="Public Tender Documents" />
            <CardContent className="space-y-2.5">
              {tender.publicDocuments.length === 0 ? (
                <p className="text-xs text-slate-500">No public attachments uploaded yet.</p>
              ) : (
                tender.publicDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-navy-700 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">{doc.fileName}</p>
                        <p className="text-[11px] text-slate-500">
                          v{doc.version} · {formatFileSize(doc.sizeBytes)}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => void handleDownload(doc.id, doc.fileName)}
                      leftIcon={<Download className="h-3 w-3" />}
                    >
                      Get
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader title="Notice Activity History" />
            <CardContent>
              <ActivityTimeline events={tender.timeline} />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
