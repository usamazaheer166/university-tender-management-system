import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck2,
  FileText,
  Lock,
  Save,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { Bid, BidFinancialLine, BidSubmissionReceipt, BidTechnicalResponse, DocumentItem } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ConfirmDialog,
  ErrorState,
  FileUploadDropzone,
  InlineBanner,
  Input,
  PageSkeleton,
  PageTransition,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
  useToast,
} from '@/components/ui';
import { formatCurrency, formatDate, formatDeadlineCountdown } from '@/lib/utils';

export function BidWorkspacePage() {
  const { tenderId = '' } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [tab, setTab] = useState<'declarations' | 'technical' | 'financial' | 'documents' | 'preview'>('declarations');
  const [bid, setBid] = useState<Bid | null>(null);
  const [receipt, setReceipt] = useState<BidSubmissionReceipt | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [eligibilityConfirmed, setEligibilityConfirmed] = useState(true);
  const [declarationsAccepted, setDeclarationsAccepted] = useState(false);
  const [techSummary, setTechSummary] = useState('');
  const [techResponses, setTechResponses] = useState<BidTechnicalResponse[]>([]);
  const [finLines, setFinLines] = useState<BidFinancialLine[]>([]);
  const [deliveryDays, setDeliveryDays] = useState(30);
  const [commercialTerms, setCommercialTerms] = useState('');
  const [docs, setDocs] = useState<DocumentItem[]>([]);

  const { data: tender, isLoading, isError, refetch } = useQuery({
    queryKey: ['bid-workspace-tender', tenderId],
    queryFn: () => api.tenders.getById(tenderId),
    enabled: Boolean(tenderId),
  });

  const { data: myBidsRes } = useQuery({
    queryKey: ['vendor-my-bids'],
    queryFn: () => api.bids.listMyBids({ pageSize: 30 }),
  });

  useEffect(() => {
    if (!myBidsRes || !tenderId) return;
    const existing = myBidsRes.data.find((b) => b.tenderId === tenderId);
    if (existing) {
      setBid(existing);
      setEligibilityConfirmed(existing.eligibilityConfirmed);
      setDeclarationsAccepted(existing.declarationsAccepted);
      setTechSummary(existing.technicalProposalSummary);
      setTechResponses(existing.technicalResponses);
      setFinLines(existing.financialLines || []);
      setDeliveryDays(existing.deliveryTimeDays || 30);
      setCommercialTerms(existing.commercialTerms || '');
      setDocs(existing.documents);
      if (existing.receipt) setReceipt(existing.receipt);
    }
  }, [myBidsRes, tenderId]);

  const startDraftMut = useMutation({
    mutationFn: () => api.bids.createDraft(tenderId, { eligibilityConfirmed, declarationsAccepted }),
    onSuccess: (created) => {
      setBid(created);
      setTechResponses(created.technicalResponses);
      setFinLines(created.financialLines || []);
      void qc.invalidateQueries({ queryKey: ['vendor-my-bids'] });
      toast({ tone: 'success', title: 'Draft Bid Initialized', description: 'You may save progress at any time prior to deadline.' });
      setTab('technical');
    },
    onError: (err) => {
      toast({ tone: 'error', title: 'Cannot Start Bid', description: err instanceof Error ? err.message : 'Unable to start draft.' });
    },
  });

  const saveDraftMut = useMutation({
    mutationFn: async () => {
      if (!bid) throw new Error('Initialize draft first.');
      return api.bids.saveDraft(bid.id, {
        eligibilityConfirmed,
        declarationsAccepted,
        technicalProposalSummary: techSummary,
        technicalResponses: techResponses,
        financialLines: finLines,
        deliveryTimeDays: deliveryDays,
        commercialTerms,
        documents: docs,
      });
    },
    onSuccess: (saved) => {
      setBid(saved);
      setFinLines(saved.financialLines || []);
      void qc.invalidateQueries({ queryKey: ['vendor-my-bids'] });
      toast({ tone: 'success', title: 'Draft Saved & Totals Validated', description: `Backend-computed total: ${formatCurrency(saved.totalAmount, saved.currency)}` });
    },
  });

  const submitBidMut = useMutation({
    mutationFn: async () => {
      if (!bid) throw new Error('Initialize draft first.');
      await api.bids.saveDraft(bid.id, {
        eligibilityConfirmed,
        declarationsAccepted,
        technicalProposalSummary: techSummary,
        technicalResponses: techResponses,
        financialLines: finLines,
        deliveryTimeDays: deliveryDays,
        commercialTerms,
        documents: docs,
      });
      return api.bids.submit(bid.id);
    },
    onSuccess: (res) => {
      setConfirmSubmit(false);
      setBid(res.bid);
      setReceipt(res.receipt);
      void qc.invalidateQueries({ queryKey: ['vendor-my-bids'] });
      toast({
        tone: 'success',
        title: 'Bid Submitted & Receipt Issued',
        description: `Immutable Receipt ${res.receipt.receiptNumber} confirmed by server.`,
      });
    },
    onError: (err) => {
      setConfirmSubmit(false);
      toast({
        tone: 'error',
        title: 'Submission Rejected by Server',
        description: err instanceof Error ? err.message : 'Bid could not be submitted.',
      });
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !tender) return <ErrorState onRetry={() => void refetch()} />;

  // Show authoritative server-confirmed receipt immediately after submission
  if (receipt) {
    return (
      <PageTransition className="max-w-3xl mx-auto space-y-6">
        <Card className="border-emerald-300 shadow-lg overflow-hidden">
          <div className="bg-navy-950 text-white p-6 sm:p-8 text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold">Official Electronic Bid Submission Receipt</h1>
            <p className="text-xs text-slate-300">
              Confirmed and sealed by the authoritative University Procurement Server.
            </p>
          </div>
          <CardContent className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 rounded-xl p-5 border border-slate-200">
              <div><span className="text-slate-500">Receipt Number</span><p className="font-mono text-sm font-bold text-emerald-800 mt-0.5">{receipt.receiptNumber}</p></div>
              <div><span className="text-slate-500">Bid ID</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{receipt.bidId}</p></div>
              <div><span className="text-slate-500">Tender Reference</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{receipt.tenderReference}</p></div>
              <div><span className="text-slate-500">Authoritative Timestamp</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{formatDate(receipt.submittedAt, true)}</p></div>
              <div className="sm:col-span-2"><span className="text-slate-500">Tender Title</span><p className="font-semibold text-slate-900 mt-0.5">{receipt.tenderTitle}</p></div>
              <div><span className="text-slate-500">Submitting Vendor</span><p className="font-semibold text-slate-900 mt-0.5">{receipt.vendorName}</p></div>
              <div><span className="text-slate-500">Submission Status</span><div className="mt-0.5"><StatusBadge status={receipt.status} /></div></div>
              <div className="sm:col-span-2"><span className="text-slate-500">Integrity Checksum</span><p className="font-mono text-[11px] text-slate-600 mt-0.5 break-all">{receipt.checksumHash}</p></div>
            </div>
            <div className="flex flex-wrap justify-between gap-3">
              <Link to="/vendor/bids"><Button variant="primary">View My Bids History</Button></Link>
              <Link to="/vendor/tenders"><Button variant="outline">Browse More Tenders</Button></Link>
            </div>
          </CardContent>
        </Card>
      </PageTransition>
    );
  }

  const countdown = formatDeadlineCountdown(tender.submissionDeadline);
  const validationErrors: string[] = [];
  if (!eligibilityConfirmed || !declarationsAccepted) validationErrors.push('Confirm eligibility and integrity declarations.');
  if (techSummary.trim().length < 15) validationErrors.push('Complete technical proposal summary (at least 15 characters).');
  if (finLines.some((l) => Number(l.unitPrice) <= 0)) validationErrors.push('Enter unit prices greater than 0.00 for all financial line items.');

  const completionSteps = [
    eligibilityConfirmed && declarationsAccepted,
    techSummary.trim().length >= 15,
    finLines.length > 0 && finLines.every((l) => Number(l.unitPrice) > 0),
    docs.length > 0,
  ];
  const completionPct = Math.round((completionSteps.filter(Boolean).length / completionSteps.length) * 100);

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Bid Workspace: ${tender.referenceNumber}`}
        description={tender.title}
        badge={
          <div className="flex items-center gap-2">
            {tender.twoEnvelopeEnabled && <Badge tone="navy">Two-Envelope Separated</Badge>}
            <Badge tone={countdown.isUrgent ? 'amber' : 'teal'}>
              <Clock className="h-3 w-3" /> {countdown.label}
            </Badge>
          </div>
        }
        actions={
          bid && (
            <Button
              variant="outline"
              size="sm"
              loading={saveDraftMut.isPending}
              onClick={() => saveDraftMut.mutate()}
              leftIcon={<Save className="h-3.5 w-3.5" />}
            >
              Save Draft & Compute Totals
            </Button>
          )
        }
      />

      {/* Completion Progress */}
      <Card>
        <CardContent className="py-3.5 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              Bid Readiness: {completionPct}%
            </span>
            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden max-w-md">
              <div className="h-full bg-teal-600 transition-all duration-300" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-navy-700" />
            Server Cutoff: <strong>{formatDate(tender.submissionDeadline, true)}</strong>
          </span>
        </CardContent>
      </Card>

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'declarations', label: '1. Declarations', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
          { id: 'technical', label: '2. Technical Envelope', icon: <FileText className="h-3.5 w-3.5" /> },
          { id: 'financial', label: '3. Financial Envelope', icon: <DollarSign className="h-3.5 w-3.5" /> },
          { id: 'documents', label: '4. Bid Documents', count: docs.length, icon: <Upload className="h-3.5 w-3.5" /> },
          { id: 'preview', label: '5. Preview & Submit', icon: <FileCheck2 className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === 'declarations' && (
        <Card>
          <CardHeader title="Eligibility & Non-Collusion Declarations" description="Confirm tender requirements before preparing your sealed envelopes." />
          <CardContent className="space-y-4">
            <ul className="space-y-2 text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200">
              {tender.eligibilityRequirements.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={eligibilityConfirmed}
                onChange={(e) => setEligibilityConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-600"
              />
              <span>I confirm our organization satisfies all stated institutional eligibility requirements.</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={declarationsAccepted}
                onChange={(e) => setDeclarationsAccepted(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-600"
              />
              <span>I certify independent bid preparation with zero undisclosed conflict of interest or collusion.</span>
            </label>
            <div className="pt-2">
              {!bid ? (
                <Button
                  variant="accent"
                  disabled={!eligibilityConfirmed || !declarationsAccepted}
                  loading={startDraftMut.isPending}
                  onClick={() => startDraftMut.mutate()}
                >
                  Initialize Draft Bid
                </Button>
              ) : (
                <Button variant="primary" onClick={() => setTab('technical')}>
                  Proceed to Technical Proposal →
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'technical' && (
        <Card>
          <CardHeader
            title="Envelope A: Technical Proposal"
            description={
              tender.twoEnvelopeEnabled
                ? 'Two-envelope separation active: do NOT include pricing figures in technical fields.'
                : 'Provide comprehensive technical compliance responses.'
            }
          />
          <CardContent className="space-y-5">
            {tender.twoEnvelopeEnabled && (
              <InlineBanner
                tone="info"
                message="Technical Envelope isolation: Committee evaluators review this envelope first without access to your Financial Proposal."
              />
            )}
            <Textarea
              label="Executive Technical Proposal Summary"
              required
              rows={4}
              value={techSummary}
              onChange={(e) => setTechSummary(e.target.value)}
              placeholder="Summarize your proposed hardware/service architecture, standards compliance, installation approach, and support SLA..."
            />
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700">Requirement-Wise Technical Responses</p>
              {techResponses.map((resp, idx) => (
                <div key={resp.criterionId} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy-900">{resp.criterionName}</p>
                    <div className="w-44">
                      <Select
                        value={resp.complianceStatus}
                        onChange={(e) =>
                          setTechResponses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, complianceStatus: e.target.value as BidTechnicalResponse['complianceStatus'] }
                                : x,
                            ),
                          )
                        }
                        options={[
                          { value: 'COMPLIANT', label: 'Fully Compliant' },
                          { value: 'PARTIAL', label: 'Partial / Equivalent' },
                          { value: 'NON_COMPLIANT', label: 'Non-Compliant' },
                        ]}
                      />
                    </div>
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="Provide specific compliance evidence, model numbers, or SLA metrics..."
                    value={resp.responseText}
                    onChange={(e) =>
                      setTechResponses((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, responseText: e.target.value } : x)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="primary" onClick={() => setTab('financial')}>
                Continue to Financial Envelope →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'financial' && (
        <Card>
          <CardHeader
            title="Envelope B: Financial Proposal (Sealed)"
            description="Authoritative bid totals are calculated and validated using exact decimal precision by the backend."
          />
          <CardContent className="space-y-5">
            <InlineBanner
              tone="warning"
              message="Strictly confidential: Financial pricing is encrypted and hidden from evaluators until technical qualification and authorized financial opening."
            />

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3.5 py-3">Item</th>
                    <th className="px-3.5 py-3 text-right">Qty</th>
                    <th className="px-3.5 py-3">Unit Price ({tender.currency})</th>
                    <th className="px-3.5 py-3">Tax %</th>
                    <th className="px-3.5 py-3 text-right">Backend Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {finLines.map((line, idx) => (
                    <tr key={line.lineItemId}>
                      <td className="px-3.5 py-3">
                        <span className="font-mono font-semibold text-navy-900 mr-1.5">{line.itemNumber}</span>
                        <span className="font-medium text-slate-900">{line.description}</span>
                      </td>
                      <td className="px-3.5 py-3 text-right tabular-nums">
                        {line.quantity} {line.unit}
                      </td>
                      <td className="px-3.5 py-3 w-36">
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={line.unitPrice}
                          onChange={(e) =>
                            setFinLines((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, unitPrice: e.target.value } : x)),
                            )
                          }
                        />
                      </td>
                      <td className="px-3.5 py-3 w-24">
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={line.taxRatePercent}
                          onChange={(e) =>
                            setFinLines((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, taxRatePercent: e.target.value } : x)),
                            )
                          }
                        />
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-semibold text-navy-900 tabular-nums">
                        {formatCurrency(line.lineTotal, tender.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-navy-50/70 border border-navy-100 p-4">
              <div className="text-xs text-slate-600">
                Click <strong>Recalculate via Backend</strong> to validate decimal totals on the server.
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Server-Validated Total</p>
                  <p className="text-lg font-bold text-navy-900 tabular-nums">
                    {formatCurrency(bid?.totalAmount || '0.00', tender.currency)}
                  </p>
                </div>
                {bid && (
                  <Button size="sm" variant="outline" loading={saveDraftMut.isPending} onClick={() => saveDraftMut.mutate()}>
                    Recalculate via Backend
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Delivery & Commissioning Lead Time (Calendar Days)"
                type="number"
                min={1}
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(Number(e.target.value))}
              />
              <Input
                label="Bid Validity & Commercial Terms"
                value={commercialTerms}
                onChange={(e) => setCommercialTerms(e.target.value)}
                placeholder="e.g., Net 30 upon installation acceptance; 90-day bid validity"
              />
            </div>

            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setTab('documents')}>
                Continue to Document Upload →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'documents' && (
        <Card>
          <CardHeader title="Required Bid Attachments" description="Upload PDF or office documents to private encrypted storage." />
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tender.requiredDocuments.map((rd) => (
                <div key={rd.code} className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs flex justify-between items-center">
                  <span className="font-medium text-slate-800">{rd.label}</span>
                  <Badge tone={rd.envelope === 'FINANCIAL' ? 'amber' : 'navy'}>{rd.envelope}</Badge>
                </div>
              ))}
            </div>
            <FileUploadDropzone
              label="Upload Bid Proposal & Compliance Documents"
              existingFiles={docs}
              onUploadFile={async (file, onProgress) => {
                const uploaded = await api.documents.uploadFile(
                  file,
                  {
                    relatedEntityType: 'BID',
                    relatedEntityId: bid?.id || tenderId,
                    documentType: 'BID_ATTACHMENT',
                    accessScope: 'COMMITTEE_CONFIDENTIAL',
                  },
                  onProgress,
                );
                setDocs((prev) => [...prev, uploaded]);
                return { id: uploaded.id, fileName: uploaded.fileName };
              }}
              onRemove={(docId) => setDocs((prev) => prev.filter((d) => d.id !== docId))}
            />
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setTab('preview')}>
                Review Submission Preview →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'preview' && (
        <Card>
          <CardHeader
            title="Final Bid Submission Preview"
            description="Review all technical, financial, and compliance items before sealing your bid."
          />
          <CardContent className="space-y-5 text-xs">
            {validationErrors.length > 0 && (
              <InlineBanner
                tone="danger"
                title="Resolve Required Items Before Submission"
                message={validationErrors.join(' ')}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div><span className="text-slate-500">Tender Reference</span><p className="font-mono font-bold text-navy-900 mt-0.5">{tender.referenceNumber}</p></div>
              <div><span className="text-slate-500">Submitting Vendor</span><p className="font-semibold text-slate-900 mt-0.5">{bid?.vendorName || 'Verified Supplier'}</p></div>
              <div><span className="text-slate-500">Server-Validated Bid Total</span><p className="text-base font-bold text-navy-900 mt-0.5 tabular-nums">{formatCurrency(bid?.totalAmount || '0.00', tender.currency)}</p></div>
            </div>

            <div>
              <p className="font-semibold text-slate-800 mb-1">Technical Proposal Summary</p>
              <p className="text-slate-600 rounded-lg border border-slate-200 p-3 bg-white">{techSummary || 'Not entered yet.'}</p>
            </div>

            <div>
              <p className="font-semibold text-slate-800 mb-1">Attached Documents ({docs.length})</p>
              {docs.length === 0 ? (
                <p className="text-amber-700">No attachments uploaded yet.</p>
              ) : (
                <ul className="list-disc pl-5 text-slate-600 space-y-1">
                  {docs.map((d) => <li key={d.id}>{d.fileName}</li>)}
                </ul>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <p className="text-slate-500">
                Submission receipt will be generated exclusively after server confirmation.
              </p>
              <Button
                variant="accent"
                disabled={!bid || validationErrors.length > 0 || countdown.isExpired}
                onClick={() => setConfirmSubmit(true)}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Seal & Submit Bid
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        loading={submitBidMut.isPending}
        title="Confirm Final Sealed Bid Submission"
        description={`Submit and cryptographically lock your electronic bid for ${tender.referenceNumber}? The backend will verify the server deadline and issue your immutable submission receipt.`}
        confirmLabel="Submit Sealed Bid"
        onConfirm={async () => {
          await submitBidMut.mutateAsync();
        }}
      />
    </PageTransition>
  );
}
