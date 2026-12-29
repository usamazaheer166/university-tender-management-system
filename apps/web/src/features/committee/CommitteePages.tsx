import { useState } from 'react';
import { Link } from 'react-router-dom';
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
  CheckCircle2,
  ClipboardCheck,
  Gavel,
  Lock,
  LockOpen,
  Scale,
  Send,
} from 'lucide-react';
import type { BidEvaluationRecord, CriterionScoreInput, OpeningEvent } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ConfirmDialog,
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
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';

export function CommitteeDashboardPage() {
  const { data: tendersRes, isLoading } = useQuery({
    queryKey: ['committee-tenders'],
    queryFn: () => api.tenders.list({ pageSize: 20 }),
  });
  const { data: conflicts = [] } = useQuery({
    queryKey: ['committee-conflicts'],
    queryFn: () => api.evaluation.listConflicts(),
  });
  const { data: openings = [] } = useQuery({
    queryKey: ['committee-openings'],
    queryFn: () => api.evaluation.listOpeningEvents(''),
  });
  const { data: evals = [] } = useQuery({
    queryKey: ['committee-evals'],
    queryFn: () => api.evaluation.listEvaluationsForTender(''),
  });

  if (isLoading) return <PageSkeleton />;

  const assigned = (tendersRes?.data || []).filter((t) =>
    ['UNDER_EVALUATION', 'OPENING', 'CLOSED', 'PENDING_AWARD_APPROVAL'].includes(t.status),
  );
  const pendingEvals = evals.filter((e) => !e.isFinalized).length;
  const completedEvals = evals.filter((e) => e.isFinalized).length;
  const pendingDeclarations = Math.max(0, assigned.length - conflicts.length);
  const upcomingOpenings = openings.filter((o) => o.status !== 'COMPLETED');

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Evaluation Committee Workspace"
        description="Complete conflict-of-interest declarations, conduct controlled bid openings, score criteria transparently, and submit recommendations."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/committee/conflicts">
              <Button variant="outline" size="sm" leftIcon={<Scale className="h-4 w-4" />}>
                COI Declarations
              </Button>
            </Link>
            <Link to="/committee/evaluations">
              <Button variant="accent" size="sm" leftIcon={<Gavel className="h-4 w-4" />}>
                Open Evaluation Workspace
              </Button>
            </Link>
          </div>
        }
      />

      {pendingDeclarations > 0 && (
        <InlineBanner
          tone="warning"
          title="Conflict-of-Interest Declaration Required"
          message={`You have ${pendingDeclarations} assigned tender(s) requiring a signed Conflict-of-Interest declaration prior to scoring.`}
          action={
            <Link to="/committee/conflicts">
              <Button size="xs" variant="outline">Complete Declaration</Button>
            </Link>
          }
        />
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <StatCard label="Assigned Tenders" value={assigned.length} icon={<ClipboardCheck className="h-4 w-4" />} tone="navy" />
        <StatCard label="Pending Evaluations" value={pendingEvals} icon={<Gavel className="h-4 w-4" />} tone="amber" />
        <StatCard label="Completed Scores" value={completedEvals} icon={<CheckCircle2 className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Pending COI" value={pendingDeclarations} icon={<Scale className="h-4 w-4" />} tone="rose" />
        <StatCard label="Upcoming Openings" value={upcomingOpenings.length} icon={<LockOpen className="h-4 w-4" />} tone="teal" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Assigned Evaluation Tenders" action={<Link to="/committee/tenders" className="text-xs font-semibold text-teal-700">All →</Link>} />
          <CardContent className="divide-y divide-slate-100 p-0">
            {assigned.map((t) => (
              <div key={t.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{t.bidCount ?? 0} sealed bids · {t.departmentName}</p>
                </div>
                <Link to="/committee/evaluations" className="shrink-0">
                  <Button size="xs" variant="outline">Evaluate</Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Scheduled & Recent Bid Opening Events" action={<Link to="/committee/opening" className="text-xs font-semibold text-teal-700">Manage →</Link>} />
          <CardContent className="divide-y divide-slate-100 p-0">
            {openings.map((ev) => (
              <div key={ev.id} className="p-4 sm:px-5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-900">
                    {ev.tenderReference} · {ev.stage} STAGE
                  </span>
                  <StatusBadge status={ev.status} />
                </div>
                <p className="text-xs font-medium text-slate-800">{ev.tenderTitle}</p>
                <p className="text-[11px] text-slate-500">
                  Scheduled: {formatDate(ev.scheduledAt, true)} · {ev.receiptReferences.length} envelopes
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function CommitteeAssignedTendersPage() {
  const { data: tendersRes, isLoading } = useQuery({
    queryKey: ['committee-tenders'],
    queryFn: () => api.tenders.list({ pageSize: 20 }),
  });

  if (isLoading) return <PageSkeleton />;
  const assigned = (tendersRes?.data || []).filter((t) =>
    ['UNDER_EVALUATION', 'OPENING', 'CLOSED', 'PENDING_AWARD_APPROVAL', 'AWARDED'].includes(t.status),
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Assigned Committee Tenders"
        description="Committee members only view tenders explicitly assigned to their committee membership."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {assigned.map((t) => (
          <Card key={t.id} hover>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
                <StatusBadge status={t.status} />
              </div>
              <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
              <p className="text-xs text-slate-600">{t.departmentName} · {t.bidCount ?? 0} sealed bids</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <Link to="/committee/conflicts"><Button size="xs" variant="outline">COI Declaration</Button></Link>
                <Link to="/committee/opening"><Button size="xs" variant="outline">Opening Record</Button></Link>
                <Link to="/committee/evaluations"><Button size="xs" variant="accent">Score & Compare</Button></Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageTransition>
  );
}

export function ConflictDeclarationPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tenderId, setTenderId] = useState('tnd-3');
  const [hasConflict, setHasConflict] = useState(false);
  const [details, setDetails] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const { data: conflicts = [], isLoading } = useQuery({
    queryKey: ['committee-conflicts'],
    queryFn: () => api.evaluation.listConflicts(),
  });
  const { data: tendersRes } = useQuery({
    queryKey: ['committee-tenders'],
    queryFn: () => api.tenders.list({ pageSize: 20 }),
  });

  const submitMut = useMutation({
    mutationFn: () => api.evaluation.submitConflict({ tenderId, hasConflict, details }),
    onSuccess: () => {
      setDetails('');
      setConfirmed(false);
      void qc.invalidateQueries({ queryKey: ['committee-conflicts'] });
      toast({
        tone: 'success',
        title: 'Conflict Declaration Recorded',
        description: 'Your signed impartiality declaration has been stored in the audit log.',
      });
    },
  });

  if (isLoading) return <PageSkeleton />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Conflict-of-Interest Declarations"
        description="Mandatory impartiality disclosure required before accessing confidential bid evaluation sheets."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Submit New Declaration" />
          <CardContent className="space-y-4">
            <Select
              label="Assigned Tender"
              value={tenderId}
              onChange={(e) => setTenderId(e.target.value)}
              options={(tendersRes?.data || []).map((t) => ({
                value: t.id,
                label: `${t.referenceNumber} — ${t.title}`,
              }))}
            />

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">Declaration Status</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setHasConflict(false)}
                  className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
                    !hasConflict ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold' : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  No Conflict of Interest
                  <span className="block text-[11px] font-normal opacity-80 mt-0.5">Impartial to participate in evaluation</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHasConflict(true)}
                  className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
                    hasConflict ? 'border-rose-500 bg-rose-50 text-rose-950 font-semibold' : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Declare Potential Conflict
                  <span className="block text-[11px] font-normal opacity-80 mt-0.5">Recusal review required</span>
                </button>
              </div>
            </div>

            <Textarea
              label={hasConflict ? 'Conflict Disclosure Details (Required)' : 'Additional Notes (Optional)'}
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe any prior affiliation or confirm zero financial/personal ties..."
            />

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-600"
              />
              <span>
                I solemnly affirm this Conflict-of-Interest declaration is truthful and understand it is permanently logged in the university procurement audit trail.
              </span>
            </label>

            <Button
              variant="primary"
              disabled={!confirmed || (hasConflict && details.trim().length < 10)}
              loading={submitMut.isPending}
              onClick={() => submitMut.mutate()}
            >
              Sign & Submit Declaration
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={`Declaration History (${conflicts.length})`} />
          <CardContent className="space-y-3">
            {conflicts.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-navy-900">{c.tenderReference}</span>
                  <Badge tone={c.hasConflict ? 'rose' : 'emerald'}>
                    {c.hasConflict ? 'Conflict Declared' : 'No Conflict'}
                  </Badge>
                </div>
                <p className="text-slate-700">{c.details || 'Confirmed zero conflict of interest.'}</p>
                <p className="text-[11px] text-slate-500">
                  Signed by {c.committeeMemberName} on {formatDate(c.declaredAt, true)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function BidOpeningRecordsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selectedEvent, setSelectedEvent] = useState<OpeningEvent | null>(null);
  const [minutes, setMinutes] = useState('');

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['committee-openings'],
    queryFn: () => api.evaluation.listOpeningEvents(''),
  });

  const recordMut = useMutation({
    mutationFn: () => {
      if (!selectedEvent) throw new Error('No event selected');
      return api.evaluation.recordOpeningEvent(selectedEvent.id, {
        minutes,
        attendees: selectedEvent.attendees.map((a) => ({ ...a, present: true })),
      });
    },
    onSuccess: (updated) => {
      setSelectedEvent(null);
      setMinutes('');
      void qc.invalidateQueries({ queryKey: ['committee-openings'] });
      void qc.invalidateQueries({ queryKey: ['committee-evals'] });
      toast({
        tone: 'success',
        title: `${updated.stage} Opening Recorded`,
        description:
          updated.stage === 'FINANCIAL'
            ? 'Authorized Financial Opening completed. Qualified bidders’ financial envelopes are now unlocked for committee evaluation.'
            : 'Technical opening minutes saved and audited.',
      });
    },
  });

  if (isLoading) return <PageSkeleton />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Bid Opening Records & Confidentiality Control"
        description="Controlled two-stage opening events. Bid contents are never exposed prior to the authorized opening stage."
      />

      <div className="space-y-5">
        {events.map((ev) => (
          <Card key={ev.id}>
            <CardHeader
              title={`${ev.tenderReference} — ${ev.stage} Envelope Opening`}
              description={`${ev.tenderTitle} · Scheduled ${formatDate(ev.scheduledAt, true)}`}
              action={
                <div className="flex items-center gap-2">
                  <StatusBadge status={ev.status} />
                  {ev.status !== 'COMPLETED' && (
                    <Button
                      size="xs"
                      variant="accent"
                      leftIcon={<LockOpen className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setSelectedEvent(ev);
                        setMinutes(
                          ev.stage === 'FINANCIAL'
                            ? 'Quorum verified. Technical qualification report confirmed. Financial envelopes unsealed for qualified bidders only; disqualified financial envelopes remain sealed.'
                            : 'Quorum verified. Technical envelopes unsealed on schedule.',
                        );
                      }}
                    >
                      Record Authorized Opening
                    </Button>
                  )}
                </div>
              }
            />
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <p className="font-semibold text-slate-800">Authorized Attendees</p>
                  {ev.attendees.map((a) => (
                    <div key={a.name} className="flex justify-between">
                      <span>{a.name} <span className="text-slate-500">({a.role})</span></span>
                      <Badge tone={a.present ? 'emerald' : 'slate'}>{a.present ? 'Present' : 'Scheduled'}</Badge>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <p className="font-semibold text-slate-800">Sealed Bid Receipt References ({ev.receiptReferences.length})</p>
                  {ev.receiptReferences.map((r) => (
                    <div key={r.receiptNumber} className="flex justify-between gap-2">
                      <span className="font-mono text-navy-900">{r.receiptNumber}</span>
                      <span className="text-slate-600 truncate">{r.envelopeStatus}</span>
                    </div>
                  ))}
                </div>
              </div>
              {ev.minutes && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <p className="font-semibold text-slate-800 mb-1">Official Opening Minutes</p>
                  <p className="text-slate-600 leading-relaxed">{ev.minutes}</p>
                  {ev.openedAt && (
                    <p className="text-[11px] text-slate-500 mt-2">
                      Recorded by {ev.recordedByName} at {formatDate(ev.openedAt, true)}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={`Record ${selectedEvent?.stage} Opening Minutes`}
        description="This action unseals authorized envelopes for this stage and writes an immutable audit event."
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedEvent(null)}>Cancel</Button>
            <Button variant="accent" loading={recordMut.isPending} disabled={minutes.trim().length < 15} onClick={() => recordMut.mutate()}>
              Confirm & Record Opening
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InlineBanner
            tone="warning"
            message="Verify physical/virtual quorum of authorized committee members before recording opening minutes."
          />
          <Textarea
            label="Official Opening Minutes"
            required
            rows={4}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
      </Modal>
    </PageTransition>
  );
}

export function EvaluationScoringWorkspacePage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<'technical' | 'financial' | 'comparison' | 'recommendation'>('technical');
  const [activeBidId, setActiveBidId] = useState('bid-ext-301');
  const [recommendedBidId, setRecommendedBidId] = useState('bid-ext-301');
  const [rationale, setRationale] = useState('');
  const [confirmRec, setConfirmRec] = useState(false);

  const { data: evals = [], isLoading } = useQuery({
    queryKey: ['committee-evals'],
    queryFn: () => api.evaluation.listEvaluationsForTender('tnd-3'),
  });
  const { data: openings = [] } = useQuery({
    queryKey: ['committee-openings'],
    queryFn: () => api.evaluation.listOpeningEvents('tnd-3'),
  });

  const [draftScores, setDraftScores] = useState<Record<string, CriterionScoreInput[]>>({});
  const [draftComments, setDraftComments] = useState<Record<string, string>>({});

  const financialUnlocked = openings.some((o) => o.stage === 'FINANCIAL' && o.status === 'COMPLETED');

  const saveScoreMut = useMutation({
    mutationFn: (rec: BidEvaluationRecord) =>
      api.evaluation.saveScore(rec.bidId, {
        scores: draftScores[rec.bidId] || rec.scores,
        overallComment: draftComments[rec.bidId] ?? rec.overallComment,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['committee-evals'] });
      toast({ tone: 'success', title: 'Evaluation Scores Saved', description: 'Weighted totals recalculated by backend.' });
    },
  });

  const submitRecMut = useMutation({
    mutationFn: () => {
      const target = evals.find((e) => e.bidId === recommendedBidId) || evals[0];
      return api.evaluation.submitRecommendation('tnd-3', {
        recommendedBidId: target.bidId,
        recommendedVendorName: target.vendorName,
        recommendedAmount: target.financialTotal || '1385000.00',
        rationale,
      });
    },
    onSuccess: () => {
      setConfirmRec(false);
      void qc.invalidateQueries({ queryKey: ['committee-evals'] });
      void qc.invalidateQueries({ queryKey: ['approvals'] });
      toast({
        tone: 'success',
        title: 'Recommendation Submitted & Locked',
        description: 'Evaluation records are now locked and queued for Approver review.',
      });
    },
  });

  if (isLoading) return <PageSkeleton />;

  const activeEval = evals.find((e) => e.bidId === activeBidId) || evals[0];
  const currentScores = activeEval ? draftScores[activeEval.bidId] || activeEval.scores : [];
  const allLocked = evals.length > 0 && evals.every((e) => e.isFinalized);

  const comparisonChartData = evals.map((e) => ({
    vendor: e.vendorName.split(' ')[0],
    Technical: Number(e.technicalTotal || 0),
    Combined: Number(e.combinedWeightedScore || 0),
  }));

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Committee Evaluation: UNI/PROC/2026/036"
        description="Solar Rooftop Microgrid & Battery Storage — Science Complex · Two-Envelope Weighted Evaluation"
        badge={allLocked ? <Badge tone="navy">Finalized & Locked</Badge> : <Badge tone="violet">Evaluation Active</Badge>}
      />

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'technical', label: 'Technical Evaluation', count: evals.length },
          { id: 'financial', label: financialUnlocked ? 'Financial Evaluation' : 'Financial (Locked)' },
          { id: 'comparison', label: 'Vendor Comparison' },
          { id: 'recommendation', label: 'Recommendation & Lock' },
        ]}
      />

      {tab === 'technical' && activeEval && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bids to Evaluate</p>
            {evals.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setActiveBidId(e.bidId)}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  e.bidId === activeEval.bidId
                    ? 'border-teal-500 bg-teal-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="font-mono text-[11px] text-slate-500">{e.bidReference}</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">{e.vendorName}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-semibold text-navy-900 tabular-nums">
                    Tech: {e.technicalTotal ?? '—'}%
                  </span>
                  <Badge tone={e.technicalPassed ? 'emerald' : 'rose'}>
                    {e.technicalPassed ? 'Qualified' : 'Disqualified'}
                  </Badge>
                </div>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-3">
            <CardHeader
              title={`Technical Score Sheet — ${activeEval.vendorName}`}
              description={`Receipt ${activeEval.bidReference} · ${activeEval.isFinalized ? 'Locked after finalization' : 'Editable prior to committee lock'}`}
              action={<Badge tone={activeEval.technicalPassed ? 'emerald' : 'rose'}>{activeEval.technicalPassed ? 'Passes Threshold' : 'Below Threshold'}</Badge>}
            />
            <CardContent className="space-y-4">
              {currentScores.map((cr, idx) => (
                <div key={cr.criterionId} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{cr.criterionName}</p>
                      <p className="text-xs text-slate-500">
                        Weight: {cr.weightPercent}% · Max Score: {cr.maxScore} · Pass Threshold: {cr.passThreshold ?? 0}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Input
                        type="number"
                        min={0}
                        max={cr.maxScore}
                        disabled={activeEval.isFinalized}
                        value={cr.score}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setDraftScores((prev) => {
                            const list = [...(prev[activeEval.bidId] || activeEval.scores)];
                            list[idx] = { ...list[idx], score: val, compliance: val >= (list[idx].passThreshold ?? 0) ? 'PASS' : 'FAIL' };
                            return { ...prev, [activeEval.bidId]: list };
                          });
                        }}
                        className="w-24"
                      />
                      <Badge tone={cr.compliance === 'PASS' ? 'emerald' : 'rose'}>{cr.compliance}</Badge>
                    </div>
                  </div>
                  <Textarea
                    rows={2}
                    disabled={activeEval.isFinalized}
                    label="Evaluator Comments & Evidence"
                    value={cr.comment}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftScores((prev) => {
                        const list = [...(prev[activeEval.bidId] || activeEval.scores)];
                        list[idx] = { ...list[idx], comment: val };
                        return { ...prev, [activeEval.bidId]: list };
                      });
                    }}
                  />
                </div>
              ))}

              <Textarea
                label="Overall Technical Assessment Notes"
                disabled={activeEval.isFinalized}
                value={draftComments[activeEval.bidId] ?? activeEval.overallComment}
                onChange={(e) => setDraftComments((prev) => ({ ...prev, [activeEval.bidId]: e.target.value }))}
                rows={2}
              />

              {!activeEval.isFinalized && (
                <div className="flex justify-end">
                  <Button variant="primary" loading={saveScoreMut.isPending} onClick={() => saveScoreMut.mutate(activeEval)}>
                    Save Technical Scores
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'financial' && (
        !financialUnlocked ? (
          <Card className="p-8 text-center space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Financial Envelopes Cryptographically Sealed</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Under Two-Envelope Confidentiality Policy, financial proposals remain inaccessible until technical qualification is complete and an authorized Financial Opening event is recorded.
            </p>
            <Link to="/committee/opening">
              <Button variant="accent" size="sm" leftIcon={<LockOpen className="h-4 w-4" />}>
                Go to Bid Opening Records
              </Button>
            </Link>
          </Card>
        ) : (
          <Card>
            <CardHeader title="Authorized Financial Evaluation (Technically Qualified Bidders Only)" description="Disqualified bidders’ financial envelopes remain sealed and unopened." />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Bidder</th>
                    <th className="px-4 py-3">Tech Status</th>
                    <th className="px-4 py-3 text-right">Technical Score</th>
                    <th className="px-4 py-3 text-right">Evaluated Financial Total</th>
                    <th className="px-4 py-3 text-right">Combined Weighted Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {evals.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{e.vendorName}</td>
                      <td className="px-4 py-3.5">
                        <Badge tone={e.technicalPassed ? 'emerald' : 'rose'}>
                          {e.technicalPassed ? 'Qualified' : 'Disqualified (Envelope Sealed)'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{e.technicalTotal}%</td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums">
                        {e.technicalPassed ? formatCurrency(e.financialTotal) : '— Sealed —'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-navy-900 tabular-nums">
                        {e.technicalPassed ? `${e.combinedWeightedScore ?? '—'}%` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      )}

      {tab === 'comparison' && (
        <div className="space-y-5">
          <InlineBanner
            tone="info"
            title="Decision Governance Notice"
            message="Comparison tables and charts assist human committee review only. Scores do not constitute an automated or final procurement award decision."
          />
          <Card>
            <CardHeader title="Vendor Score Comparison Chart" />
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="vendor" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Technical" fill="#0B192C" radius={[6, 6, 0, 0]} />
                  {financialUnlocked && <Bar dataKey="Combined" fill="#0D9488" radius={[6, 6, 0, 0]} />}
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'recommendation' && (
        <Card>
          <CardHeader title="Committee Award Recommendation" description="Submitting locks evaluation score sheets and routes the dossier to the Approver queue." />
          <CardContent className="space-y-4">
            {allLocked ? (
              <InlineBanner
                tone="success"
                title="Evaluation Finalized & Locked"
                message="This committee recommendation has been submitted to the Approver. Modifications require an audited reopening workflow."
              />
            ) : (
              <>
                <Select
                  label="Recommended Technically Qualified Bidder"
                  value={recommendedBidId}
                  onChange={(e) => setRecommendedBidId(e.target.value)}
                  options={evals
                    .filter((e) => e.technicalPassed)
                    .map((e) => ({
                      value: e.bidId,
                      label: `${e.vendorName} (Tech: ${e.technicalTotal}%${e.financialTotal ? ` · ${formatCurrency(e.financialTotal)}` : ''})`,
                    }))}
                />
                <Textarea
                  label="Committee Recommendation Rationale"
                  required
                  rows={4}
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  placeholder="Document the committee's consensus rationale, value-for-money assessment, and risk mitigations..."
                />
                <div className="flex justify-end">
                  <Button
                    variant="accent"
                    disabled={rationale.trim().length < 20}
                    onClick={() => setConfirmRec(true)}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Submit Recommendation to Approver
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmRec}
        onClose={() => setConfirmRec(false)}
        loading={submitRecMut.isPending}
        title="Finalize Evaluation & Submit Recommendation"
        description="Submitting locks all individual committee evaluation records and forwards the consolidated recommendation to the University Approver."
        confirmLabel="Lock & Submit Recommendation"
        onConfirm={async () => {
          await submitRecMut.mutateAsync();
        }}
      />
    </PageTransition>
  );
}
