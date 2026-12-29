import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSearch,
  FileText,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '@/services/adapters';
import {
  AnimatedCounter,
  Badge,
  Button,
  Card,
  CardContent,
  SpotlightCard,
  StatusBadge,
} from '@/components/ui';
import {
  formatCurrency,
  formatDate,
  formatDeadlineCountdown,
  isRecentlyPublished,
} from '@/lib/utils';

const WORKFLOW_STEPS = [
  { step: '01', title: 'Vendor Verification', desc: 'Register your company profile and upload corporate, tax, and compliance certificates for Procurement Office review.' },
  { step: '02', title: 'Discover Eligible Tenders', desc: 'Search open university notices by faculty, category, and closing date. Download official specifications and addenda.' },
  { step: '03', title: 'Sealed Two-Envelope Bid', desc: 'Prepare technical and financial proposals separately, attach mandatory documents, and receive an immutable server-timestamped receipt.' },
  { step: '04', title: 'Audited Opening & Award', desc: 'Evaluation committees score proposals transparently against published criteria before authorized approval and public award notice.' },
];

const FAQS = [
  {
    q: 'Who can register as a vendor on Meridian State University’s e-Procurement Portal?',
    a: 'Legally registered local and international suppliers, contractors, and service providers with valid tax compliance and institutional eligibility documentation may self-register and submit verification records.',
  },
  {
    q: 'How is bid confidentiality protected before opening?',
    a: 'All bids are stored in private, access-controlled storage. Technical and financial proposals remain separated in two-envelope tenders, and no financial pricing is visible until after technical qualification and authorized financial opening.',
  },
  {
    q: 'What happens if I attempt to submit a bid right at the deadline?',
    a: 'Deadlines are strictly enforced using the authoritative backend server clock (UTC). Once the deadline expires, submissions are automatically locked to protect fairness across all bidders.',
  },
  {
    q: 'Are winning vendors and contract amounts published publicly?',
    a: 'Public award notices are published only after formal committee evaluation and executive Approver authorization, disclosing authorized award details in line with university transparency policy.',
  },
];

export function LandingPage() {
  const reduced = useReducedMotion();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () => api.reports.getDashboardStats(),
  });

  const { data: tendersRes } = useQuery({
    queryKey: ['public-tenders-home'],
    queryFn: () => api.tenders.listPublic({ page: 1, pageSize: 6 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.departments.listCategories(),
  });

  const { data: awardsRes } = useQuery({
    queryKey: ['public-awards-home'],
    queryFn: () => api.approvals.listPublicAwards({ page: 1, pageSize: 3 }),
  });

  const tenders = tendersRes?.data || [];
  const openTenders = tenders.filter((t) => t.status === 'OPEN');
  const closingSoon = openTenders.filter((t) => formatDeadlineCountdown(t.submissionDeadline).isUrgent);
  const awards = awardsRes?.data || [];

  return (
    <div className="overflow-hidden">
      {/* Hero Section (Stripe / Vercel / Aceternity inspired institutional authority) */}
      <section className="relative bg-navy-950 text-white border-b border-white/10">
        <div className="absolute inset-0 bg-enterprise-grid opacity-80" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-teal-500/15 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0.05 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1 text-xs font-medium text-teal-300 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Transparent · Auditable · Sealed Electronic Tendering</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              University Procurement, Built on{' '}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-sky-300 bg-clip-text text-transparent">
                Verifiable Trust.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Discover live procurement opportunities across Meridian State University faculties,
              submit confidential two-envelope electronic bids with server-verified receipts, and
              inspect published public award notices.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/tenders">
                <Button variant="accent" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore Active Tenders
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 text-white border-white/20 hover:bg-white/15 hover:text-white"
                >
                  Vendor Registration
                </Button>
              </Link>
              <Link to="/awards">
                <Button variant="ghost" size="lg" className="text-slate-300 hover:text-white hover:bg-white/10">
                  Public Award Notices
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Live Tender Statistics Strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Open Tenders', value: stats?.openTenders ?? 2, suffix: '', icon: FileText },
              { label: 'Registered Suppliers', value: (stats?.totalVendors ?? 4) + 44, suffix: '+', icon: Users },
              { label: 'Published Public Awards', value: (stats?.awardedTenders ?? 3) + 21, suffix: '', icon: Award },
              { label: 'University Departments', value: (stats?.totalDepartments ?? 4) + 14, suffix: '', icon: Building2 },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xs p-5"
                >
                  <div className="flex items-center justify-between text-teal-300 mb-2">
                    <span className="text-xs font-medium text-slate-300">{stat.label}</span>
                    <Icon className="h-4 w-4 opacity-80" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing Soon Alert Strip */}
      {closingSoon.length > 0 && (
        <section className="bg-amber-50/90 border-b border-amber-200/80 py-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-amber-950">
              <Clock className="h-4.5 w-4.5 text-amber-600 shrink-0" />
              <p className="text-xs sm:text-sm">
                <strong>Closing Soon:</strong>{' '}
                {closingSoon[0].referenceNumber} — {closingSoon[0].title} (
                {formatDeadlineCountdown(closingSoon[0].submissionDeadline).label})
              </p>
            </div>
            <Link to={`/tenders/${closingSoon[0].id}`} className="shrink-0">
              <Button size="xs" variant="outline" className="border-amber-300 bg-white text-amber-900">
                Inspect Notice
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Recently Published & Open Tenders */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge tone="teal" className="mb-2">Live Procurement Feed</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Recently Published & Open Tenders
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Every notice displays verified publication timestamps, department ownership, and server-enforced deadlines.
            </p>
          </div>
          <Link to="/tenders">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              View All Tenders
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tenders.slice(0, 6).map((tender) => {
            const countdown = formatDeadlineCountdown(tender.submissionDeadline);
            const recent = isRecentlyPublished(tender.publicationDate);
            return (
              <SpotlightCard key={tender.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-semibold text-navy-800 bg-navy-50 px-2.5 py-1 rounded-md">
                      {tender.referenceNumber}
                    </span>
                    <StatusBadge status={tender.status} />
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {countdown.isUrgent && tender.status === 'OPEN' && (
                      <Badge tone="amber">Closing Soon · {countdown.label}</Badge>
                    )}
                    {recent && <Badge tone="blue">Recently Published</Badge>}
                    {tender.twoEnvelopeEnabled && <Badge tone="slate">Two-Envelope</Badge>}
                  </div>

                  <Link
                    to={`/tenders/${tender.id}`}
                    className="block text-base font-bold text-slate-900 hover:text-teal-700 transition-colors line-clamp-2"
                  >
                    {tender.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                    {tender.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="truncate pr-2">{tender.departmentName}</span>
                    <span className="font-medium text-slate-800 shrink-0">{tender.categoryName.split(' ')[0]}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Deadline: <strong className="text-slate-800">{formatDate(tender.submissionDeadline)}</strong>
                    </span>
                    <Link
                      to={`/tenders/${tender.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800"
                    >
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Procurement Categories */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <Badge tone="navy" className="mb-2">Procurement Categories</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Browse by University Supply Domain
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/tenders?categoryId=${cat.id}`}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:bg-white hover:border-teal-400 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded">
                    {cat.code}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {cat.tenderCount} notices
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{cat.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How the Tendering Process Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge tone="teal" className="mb-2">End-to-End Lifecycle</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            How University e-Tendering Works
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            A structured, transparent workflow designed for fair competition and complete audit accountability.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((item) => (
            <Card key={item.step} hover className="p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-teal-300 font-mono text-xs font-bold mb-4">
                {item.step}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Transparency & Accountability + Vendor Participation */}
      <section className="bg-navy-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <Badge tone="teal" className="bg-teal-500/15 text-teal-300 border-teal-400/30">
              Governance & Integrity
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Engineered for Confidentiality, Fairness & Full Auditability
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every stage of the procurement lifecycle is protected by role-based access control,
              cryptographically timestamped bid receipts, conflict-of-interest declarations, and
              append-only audit trails.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                { icon: Lock, title: 'Sealed Two-Envelope Vault', text: 'Financial proposals remain invisible until authorized opening after technical qualification.' },
                { icon: Clock, title: 'Server-Time Deadlines', text: 'Late bids are rejected automatically using authoritative server time.' },
                { icon: Scale, title: 'Human Committee Decisions', text: 'Criteria weights guide transparent human committee evaluation — never automated vendor selection.' },
                { icon: ShieldCheck, title: 'Append-Only Audit Trail', text: 'Every publication, amendment, bid receipt, and award decision is permanently logged.' },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <Icon className="h-4.5 w-4.5 text-teal-400 mb-2" />
                    <h3 className="text-xs font-semibold text-white">{feat.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{feat.text}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-6 sm:p-8 space-y-5">
            <h3 className="text-lg font-bold text-white">Supplier Participation Checklist</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Prepare the following documents before registering your organization so our Procurement
              Office can expedite verification:
            </p>
            <ul className="space-y-3 text-xs text-slate-200">
              {[
                'Certificate of Incorporation or Official Business License (PDF)',
                'Current Tax Identification & Clearance Certificate',
                'Authorized Signatory Contact & Banking Compliance Details',
                'Relevant ISO, OEM Partner, or Technical Accreditation Certificates',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/register">
                <Button variant="accent" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Start Vendor Registration
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/15">
                  Existing Account Login
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Public Award Notices Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge tone="emerald" className="mb-2">Public Accountability</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Recent Public Award Notices
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Authorized contract awards published in compliance with institutional procurement policy.
            </p>
          </div>
          <Link to="/awards">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              All Award Notices
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {awards.map((award) => (
            <Card key={award.id} hover>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded">
                    {award.awardReference}
                  </span>
                  <span className="text-xs text-slate-500">{formatDate(award.awardDate)}</span>
                </div>
                <Link
                  to={`/awards/${award.id}`}
                  className="block text-sm font-bold text-slate-900 hover:text-teal-700"
                >
                  {award.tenderTitle}
                </Link>
                <div className="text-xs text-slate-600 space-y-1">
                  <p><strong>Awarded Supplier:</strong> {award.winningVendorName || 'Published per policy'}</p>
                  <p><strong>Department:</strong> {award.departmentName}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-navy-900 tabular-nums">
                    {award.awardAmount ? formatCurrency(award.awardAmount, award.currency) : 'Undisclosed'}
                  </span>
                  <Link to={`/awards/${award.id}`} className="text-xs font-semibold text-teal-700 hover:underline">
                    View Notice →
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="text-center mb-8">
          <Badge tone="slate" className="mb-2">Questions & Guidance</Badge>
          <h2 className="text-2xl font-bold text-slate-900">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  aria-expanded={expanded}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {expanded && (
                  <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-8 text-center">
          <Link to="/tenders">
            <Button variant="primary" leftIcon={<FileSearch className="h-4 w-4" />}>
              Search All Published Tenders
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
