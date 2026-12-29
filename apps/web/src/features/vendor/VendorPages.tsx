import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { Bid, Tender } from '@utms/shared-types';
import { vendorCompanyProfileSchema, type VendorCompanyProfileFormValues } from '@utms/validation';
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
  EmptyState,
  ErrorState,
  FileUploadDropzone,
  InlineBanner,
  Input,
  PageSkeleton,
  PageTransition,
  Select,
  SpotlightCard,
  StatCard,
  StatusBadge,
  Textarea,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatCurrency, formatDate, formatDeadlineCountdown, formatFileSize } from '@/lib/utils';

export function VendorDashboardPage() {
  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: ['vendor-my-profile'],
    queryFn: () => api.vendors.getMyProfile(),
  });
  const { data: tendersRes } = useQuery({
    queryKey: ['vendor-open-tenders'],
    queryFn: () => api.tenders.listPublic({ status: 'OPEN', pageSize: 10 }),
  });
  const { data: bidsRes } = useQuery({
    queryKey: ['vendor-my-bids'],
    queryFn: () => api.bids.listMyBids({ pageSize: 10 }),
  });
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications.list(),
  });

  if (loadingProfile || !profile) return <PageSkeleton />;

  const tenders = tendersRes?.data || [];
  const eligibleCount = tenders.filter((t) => t.vendorEligibility?.isEligible).length;
  const savedCount = tenders.filter((t) => t.isSavedByVendor).length;
  const closingSoon = tenders.filter((t) => formatDeadlineCountdown(t.submissionDeadline).isUrgent);
  const bids = bidsRes?.data || [];
  const draftBids = bids.filter((b) => b.status === 'DRAFT').length;
  const submittedBids = bids.filter((b) => b.status !== 'DRAFT' && b.status !== 'WITHDRAWN').length;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile.legalName}`}
        description="Manage company verification, discover eligible tenders, and prepare sealed two-envelope bids."
        badge={<StatusBadge status={profile.verificationStatus} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/vendor/verification">
              <Button variant="outline" size="sm" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Verification Docs
              </Button>
            </Link>
            <Link to="/vendor/tenders">
              <Button variant="accent" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Browse Open Tenders
              </Button>
            </Link>
          </div>
        }
      />

      {profile.verificationStatus !== 'APPROVED' ? (
        <InlineBanner
          tone="warning"
          title="Company Verification Pending"
          message={
            profile.reviewerNotes ||
            'Upload required registration and tax clearance certificates so Procurement can activate bidding privileges.'
          }
          action={
            <Link to="/vendor/verification">
              <Button size="xs" variant="outline">Upload Documents</Button>
            </Link>
          }
        />
      ) : (
        <InlineBanner
          tone="success"
          title="Verified University Supplier"
          message={`Registration ${profile.registrationNumber} verified. You are authorized to bid on eligible open tenders.`}
        />
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard label="Open Tenders" value={tenders.length} icon={<FileText className="h-4 w-4" />} tone="navy" />
        <StatCard label="Eligible Tenders" value={eligibleCount} icon={<CheckCircle2 className="h-4 w-4" />} tone="emerald" />
        <StatCard label="Saved Tenders" value={savedCount} icon={<Bookmark className="h-4 w-4" />} tone="teal" />
        <StatCard label="Active Draft Bids" value={draftBids} icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Submitted Bids" value={submittedBids} icon={<FileCheck2 className="h-4 w-4" />} tone="blue" />
        <StatCard label="Awarded Contracts" value={profile.awardedContractsCount} icon={<Award className="h-4 w-4" />} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Closing-Soon Opportunities */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Closing-Soon & Eligible Opportunities"
            description="Deadlines enforced using authoritative server clock."
            action={<Link to="/vendor/tenders" className="text-xs font-semibold text-teal-700">Browse All →</Link>}
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(closingSoon.length ? closingSoon : tenders).slice(0, 4).map((t) => {
              const cd = formatDeadlineCountdown(t.submissionDeadline);
              return (
                <div key={t.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
                      {cd.isUrgent && <Badge tone="amber">Closing Soon · {cd.label}</Badge>}
                      {t.vendorEligibility?.isEligible && <Badge tone="emerald">Eligible</Badge>}
                    </div>
                    <Link to={`/tenders/${t.id}`} className="block text-sm font-semibold text-slate-900 hover:text-teal-700">
                      {t.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {t.departmentName} · Closes {formatDate(t.submissionDeadline, true)}
                    </p>
                  </div>
                  <Link to={`/vendor/bids/workspace/${t.id}`} className="shrink-0">
                    <Button size="xs" variant="accent">Prepare Bid</Button>
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent Notifications */}
        <Card>
          <CardHeader
            title="Recent Alerts"
            action={<Link to="/notifications" className="text-xs font-semibold text-teal-700">All →</Link>}
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="px-4 py-3 space-y-1">
                <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                <p className="text-[11px] text-slate-600 line-clamp-2">{n.message}</p>
                <p className="text-[10px] text-slate-400">{formatDate(n.createdAt, true)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

export function VendorCompanyProfilePage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: profile, isLoading } = useQuery({
    queryKey: ['vendor-my-profile'],
    queryFn: () => api.vendors.getMyProfile(),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.departments.listCategories(),
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VendorCompanyProfileFormValues>({
    resolver: zodResolver(vendorCompanyProfileSchema),
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      legalName: profile.legalName,
      registrationNumber: profile.registrationNumber,
      taxId: profile.taxId,
      addressLine1: profile.addressLine1,
      city: profile.city,
      country: profile.country,
      postalCode: profile.postalCode || '',
      website: profile.website || '',
      primaryContactName: profile.primaryContactName,
      primaryContactEmail: profile.primaryContactEmail,
      primaryContactPhone: profile.primaryContactPhone,
      summary: profile.summary || '',
    });
    setSelectedCategories(profile.businessCategories);
  }, [profile, reset]);

  const onSubmit = async (vals: VendorCompanyProfileFormValues) => {
    await api.vendors.updateMyProfile({ ...vals, businessCategories: selectedCategories });
    void qc.invalidateQueries({ queryKey: ['vendor-my-profile'] });
    toast({ tone: 'success', title: 'Company Profile Updated', description: 'Your institutional vendor profile has been saved.' });
  };

  if (isLoading || !profile) return <PageSkeleton />;

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Company Profile"
        description="Maintain legal registration identifiers, tax IDs, authorized contacts, and business supply categories."
        badge={<StatusBadge status={profile.verificationStatus} />}
      />

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Legal Company Name" required error={errors.legalName?.message} {...register('legalName')} />
              <Input label="Registration Number" required error={errors.registrationNumber?.message} {...register('registrationNumber')} />
              <Input label="Tax Identification Number (TIN)" required error={errors.taxId?.message} {...register('taxId')} />
              <Input label="Company Website" placeholder="https://example.com" error={errors.website?.message} {...register('website')} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3">
                <Input label="Registered Street Address" required error={errors.addressLine1?.message} {...register('addressLine1')} />
              </div>
              <Input label="City" required error={errors.city?.message} {...register('city')} />
              <Input label="Country" required error={errors.country?.message} {...register('country')} />
              <Input label="Postal Code" error={errors.postalCode?.message} {...register('postalCode')} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <Input label="Primary Contact Name" required error={errors.primaryContactName?.message} {...register('primaryContactName')} />
              <Input label="Primary Contact Email" type="email" required error={errors.primaryContactEmail?.message} {...register('primaryContactEmail')} />
              <Input label="Primary Contact Phone" required error={errors.primaryContactPhone?.message} {...register('primaryContactPhone')} />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-700">Business Supply Categories</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = selectedCategories.includes(cat.name);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategories((prev) =>
                          active ? prev.filter((x) => x !== cat.name) : [...prev, cat.name],
                        )
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <Textarea label="Company Capabilities Summary" rows={3} error={errors.summary?.message} {...register('summary')} />

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={isSubmitting}>
                Save Company Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function VendorVerificationDocsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [docType, setDocType] = useState('TAX_CLEARANCE');

  const { data: profile, isLoading } = useQuery({
    queryKey: ['vendor-my-profile'],
    queryFn: () => api.vendors.getMyProfile(),
  });

  if (isLoading || !profile) return <PageSkeleton />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Supplier Verification Documents"
        description="Upload corporate, tax, and accreditation certificates. Monitor expiry dates and Procurement Officer review notes."
        badge={<StatusBadge status={profile.verificationStatus} />}
      />

      {profile.reviewerNotes && (
        <InlineBanner
          tone={profile.verificationStatus === 'APPROVED' ? 'success' : 'warning'}
          title="Procurement Reviewer Notes"
          message={profile.reviewerNotes}
        />
      )}

      <Card>
        <CardHeader title="Upload New or Updated Verification Document" description="Resubmission replaces expired or rejected compliance records." />
        <CardContent className="space-y-4">
          <div className="max-w-xs">
            <Select
              label="Document Classification"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              options={[
                { value: 'BUSINESS_REGISTRATION', label: 'Business Registration / Incorporation' },
                { value: 'TAX_CLEARANCE', label: 'Tax Clearance Certificate' },
                { value: 'QUALITY_CERTIFICATION', label: 'ISO / Quality Accreditation' },
                { value: 'INSURANCE_CERTIFICATE', label: 'Liability Insurance Certificate' },
                { value: 'AUDITED_FINANCIALS', label: 'Audited Financial Statements' },
              ]}
            />
          </div>
          <FileUploadDropzone
            label="Select Verification Certificate"
            onUploadFile={async (file, onProgress) => {
              const doc = await api.documents.uploadFile(
                file,
                {
                  relatedEntityType: 'VENDOR',
                  relatedEntityId: profile.id,
                  documentType: docType,
                  accessScope: 'VENDOR_PRIVATE',
                },
                onProgress,
              );
              void qc.invalidateQueries({ queryKey: ['vendor-my-profile'] });
              toast({
                tone: 'success',
                title: 'Verification Document Uploaded',
                description: `${doc.fileName} queued for Procurement verification.`,
              });
              return { id: doc.id, fileName: doc.fileName };
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader title={`Uploaded Compliance Documents (${profile.documents.length})`} />
        <CardContent className="divide-y divide-slate-100 p-0">
          {profile.documents.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No verification documents yet" description="Upload your business license and tax compliance certificate above." icon={<Upload className="h-6 w-6" />} />
            </div>
          ) : (
            profile.documents.map((doc) => {
              const expiringSoon =
                doc.expiryDate && new Date(doc.expiryDate).getTime() - Date.now() <= 30 * 86400000;
              return (
                <div key={doc.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{doc.fileName}</p>
                      <StatusBadge status={doc.verificationStatus || 'PENDING'} />
                      {expiringSoon && <Badge tone="amber">Expiring Soon</Badge>}
                    </div>
                    <p className="text-xs text-slate-500">
                      v{doc.version} · {formatFileSize(doc.sizeBytes)} · Uploaded {formatDate(doc.uploadedAt)}
                      {doc.expiryDate ? ` · Expires ${formatDate(doc.expiryDate)}` : ''}
                    </p>
                    {doc.reviewerNotes && (
                      <p className="text-xs text-slate-700 bg-slate-50 rounded px-2.5 py-1 mt-1 inline-block">
                        Reviewer: {doc.reviewerNotes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function VendorBrowseTendersPage() {
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(params.get('saved') === 'true');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-browse-tenders', { search, savedOnly }],
    queryFn: () =>
      api.tenders.listPublic({
        search: search || undefined,
        savedOnly: savedOnly || undefined,
        pageSize: 15,
      }),
  });

  const saveMut = useMutation({
    mutationFn: (id: string) => api.tenders.toggleSave(id),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['vendor-browse-tenders'] });
      void qc.invalidateQueries({ queryKey: ['vendor-open-tenders'] });
      toast({
        tone: 'info',
        title: res.saved ? 'Tender Saved' : 'Removed from Saved',
        description: res.saved ? 'Added to your saved opportunities list.' : 'Removed from saved list.',
      });
    },
  });

  const tenders = data?.data || [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={savedOnly ? 'Saved Tenders' : 'Discover & Bid on Tenders'}
        description="Eligibility indicators are supplied directly by the backend policy engine."
        actions={
          <Button
            size="sm"
            variant={savedOnly ? 'primary' : 'outline'}
            onClick={() => setSavedOnly((v) => !v)}
            leftIcon={<Bookmark className="h-3.5 w-3.5" />}
          >
            {savedOnly ? 'Showing Saved Only' : 'Filter Saved'}
          </Button>
        }
      />

      <div className="max-w-md">
        <Input
          placeholder="Search tenders by title, reference, or faculty..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <PageSkeleton />
      ) : tenders.length === 0 ? (
        <EmptyState
          title="No tenders found"
          description={savedOnly ? 'You have not bookmarked any tenders yet.' : 'Try adjusting your search keywords.'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tenders.map((t: Tender) => {
            const cd = formatDeadlineCountdown(t.submissionDeadline);
            const eligible = t.vendorEligibility?.isEligible;
            return (
              <SpotlightCard key={t.id} className="p-5 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900 bg-navy-50 px-2.5 py-0.5 rounded">
                      {t.referenceNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={t.status} />
                      <button
                        type="button"
                        onClick={() => saveMut.mutate(t.id)}
                        aria-label={t.isSavedByVendor ? 'Unsave tender' : 'Save tender'}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-teal-700 cursor-pointer"
                      >
                        {t.isSavedByVendor ? (
                          <BookmarkCheck className="h-4 w-4 text-teal-600" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Link to={`/tenders/${t.id}`} className="block text-base font-bold text-slate-900 hover:text-teal-700">
                    {t.title}
                  </Link>

                  <p className="text-xs text-slate-600 line-clamp-2">{t.description}</p>

                  {/* Backend-determined eligibility box */}
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      eligible
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <p className="font-semibold">
                      {eligible ? 'Backend Eligibility: Eligible to Bid' : 'Backend Eligibility: Not Eligible / Closed'}
                    </p>
                    {t.vendorEligibility?.reasons?.length ? (
                      <p className="text-[11px] opacity-85 mt-0.5">{t.vendorEligibility.reasons.join(' · ')}</p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <p className="text-slate-500">Closes {formatDate(t.submissionDeadline)}</p>
                    <p className={cd.isUrgent ? 'text-amber-700 font-semibold' : 'text-slate-700 font-medium'}>
                      {cd.label}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link to={`/tenders/${t.id}`}>
                      <Button size="xs" variant="outline">Details</Button>
                    </Link>
                    {t.status === 'OPEN' && eligible && (
                      <Link to={`/vendor/bids/workspace/${t.id}`}>
                        <Button size="xs" variant="accent">Open Bid Workspace</Button>
                      </Link>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}

export function VendorMyBidsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-my-bids', status],
    queryFn: () => api.bids.listMyBids({ status: status || undefined, pageSize: 20 }),
  });

  const columns: ColumnDef<Bid>[] = [
    {
      key: 'tender',
      header: 'Tender Reference & Title',
      render: (b) => (
        <div>
          <span className="font-mono text-xs font-semibold text-navy-900">{b.tenderReference}</span>
          <p className="text-sm font-semibold text-slate-900">{b.tenderTitle}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Your Bid Total',
      align: 'right',
      render: (b) => (
        <span className="font-semibold text-navy-900 tabular-nums">
          {formatCurrency(b.totalAmount, b.currency)}
        </span>
      ),
    },
    {
      key: 'receipt',
      header: 'Receipt Number',
      render: (b) => (
        <span className="font-mono text-xs text-slate-700">{b.receipt?.receiptNumber || 'Draft (Not Submitted)'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Bid Status',
      render: (b) => <StatusBadge status={b.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (b) => (
        <Button
          size="xs"
          variant={b.status === 'DRAFT' ? 'accent' : 'outline'}
          onClick={() =>
            navigate(b.status === 'DRAFT' ? `/vendor/bids/workspace/${b.tenderId}` : `/vendor/bids/${b.id}`)
          }
        >
          {b.status === 'DRAFT' ? 'Continue Draft' : 'View Receipt & Details'}
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="My Bids & Submission Receipts"
        description="View your draft, locked/submitted, and withdrawn bids. Competitor bids are strictly confidential and never accessible."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All My Bids', val: '' },
          { label: 'Drafts', val: 'DRAFT' },
          { label: 'Received / Locked', val: 'RECEIVED_LOCKED' },
          { label: 'Withdrawn', val: 'WITHDRAWN' },
        ].map((chip) => (
          <Button
            key={chip.label}
            size="xs"
            variant={status === chip.val ? 'primary' : 'outline'}
            onClick={() => setStatus(chip.val)}
          >
            {chip.label}
          </Button>
        ))}
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(b) => b.id}
          loading={isLoading}
          emptyTitle="No bids in this view"
          emptyDescription="Browse open eligible tenders to start preparing your first sealed proposal."
          emptyAction={
            <Link to="/vendor/tenders">
              <Button variant="accent" size="sm">Browse Open Tenders</Button>
            </Link>
          }
          mobileCard={(b) => (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-semibold text-navy-900">{b.tenderReference}</span>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-sm font-semibold text-slate-900">{b.tenderTitle}</p>
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-navy-900">{formatCurrency(b.totalAmount, b.currency)}</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    navigate(b.status === 'DRAFT' ? `/vendor/bids/workspace/${b.tenderId}` : `/vendor/bids/${b.id}`)
                  }
                >
                  Open
                </Button>
              </div>
            </div>
          )}
        />
      )}
    </PageTransition>
  );
}

export function VendorBidDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const { data: bid, isLoading, isError, refetch } = useQuery({
    queryKey: ['vendor-bid', id],
    queryFn: () => api.bids.getById(id),
    enabled: Boolean(id),
  });

  const withdrawMut = useMutation({
    mutationFn: (reason: string) => api.bids.withdraw(id, reason),
    onSuccess: () => {
      setWithdrawOpen(false);
      void qc.invalidateQueries({ queryKey: ['vendor-bid', id] });
      void qc.invalidateQueries({ queryKey: ['vendor-my-bids'] });
      toast({ tone: 'warning', title: 'Bid Withdrawn', description: 'Withdrawal recorded in the immutable audit log.' });
    },
  });

  if (isLoading) return <PageSkeleton />;
  if (isError || !bid) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title={`Bid for ${bid.tenderReference}`}
        description={bid.tenderTitle}
        badge={<StatusBadge status={bid.status} />}
        actions={
          bid.canWithdraw && bid.status === 'RECEIVED_LOCKED' && (
            <Button variant="danger" size="sm" onClick={() => setWithdrawOpen(true)}>
              Withdraw Bid (Before Deadline)
            </Button>
          )
        }
      />

      {bid.receipt && (
        <Card className="border-emerald-300 bg-emerald-50/40">
          <CardHeader
            title="Immutable Server-Generated Submission Receipt"
            description="Cryptographically confirmed by backend server clock."
            action={<Badge tone="emerald">Verified Receipt</Badge>}
          />
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div><span className="text-slate-500">Receipt Number</span><p className="font-mono font-bold text-emerald-900 mt-0.5">{bid.receipt.receiptNumber}</p></div>
            <div><span className="text-slate-500">Bid ID</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{bid.receipt.bidId}</p></div>
            <div><span className="text-slate-500">Server Timestamp</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{formatDate(bid.receipt.submittedAt, true)}</p></div>
            <div><span className="text-slate-500">Tender Reference</span><p className="font-mono font-semibold text-slate-900 mt-0.5">{bid.receipt.tenderReference}</p></div>
            <div><span className="text-slate-500">Checksum Hash</span><p className="font-mono text-[11px] text-slate-700 truncate mt-0.5">{bid.receipt.checksumHash}</p></div>
            <div><span className="text-slate-500">Locked Status</span><div className="mt-0.5"><StatusBadge status={bid.receipt.status} /></div></div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader title="Submitted Proposal Summary (Visible Only to Submitting Vendor)" />
        <CardContent className="space-y-4 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-center gap-2 text-slate-600">
            <Lock className="h-4 w-4 text-navy-700 shrink-0" />
            <span>Your sealed bid is encrypted and isolated. Competitor submissions are strictly confidential.</span>
          </div>
          <div>
            <p className="font-semibold text-slate-700 mb-1">Technical Proposal Summary</p>
            <p className="text-slate-600 leading-relaxed">{bid.technicalProposalSummary || '—'}</p>
          </div>
          {bid.financialLines && (
            <div className="pt-3 border-t border-slate-100">
              <p className="font-semibold text-slate-700 mb-2">Financial Line Schedule</p>
              <div className="overflow-x-auto">
                <table className="w-full text-left border border-slate-200 rounded-lg">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Unit Price</th>
                      <th className="px-3 py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bid.financialLines.map((l) => (
                      <tr key={l.lineItemId}>
                        <td className="px-3 py-2 font-medium">{l.itemNumber} — {l.description}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.quantity}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(l.unitPrice, bid.currency)}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(l.lineTotal, bid.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-right text-sm font-bold text-navy-900 mt-3 tabular-nums">
                Backend-Verified Total: {formatCurrency(bid.totalAmount, bid.currency)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        destructive
        requireReason
        loading={withdrawMut.isPending}
        title="Withdraw Submitted Bid"
        description="Withdrawing cancels this submission before the closing deadline and logs an immutable audit event."
        confirmLabel="Confirm Withdrawal"
        onConfirm={async (reason) => {
          if (reason) await withdrawMut.mutateAsync(reason);
        }}
      />
    </PageTransition>
  );
}
