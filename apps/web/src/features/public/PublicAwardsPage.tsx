import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Award, Building2, Calendar, CheckCircle2, Search } from 'lucide-react';
import { api } from '@/services/adapters';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  PageSkeleton,
  PageTransition,
  Select,
  StatusBadge,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';

export function PublicAwardsPage() {
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  const { data: deptsRes } = useQuery({
    queryKey: ['departments-awards'],
    queryFn: () => api.departments.list({ pageSize: 50 }),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-awards', { search, departmentId }],
    queryFn: () =>
      api.approvals.listPublicAwards({
        search: search || undefined,
        departmentId: departmentId || undefined,
      }),
  });

  const awards = data?.data || [];

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <Badge tone="emerald" className="mb-2">Transparency Registry</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Public Award Notices</h1>
        <p className="text-sm text-slate-600 mt-1">
          Published contract awards authorized by the University Approver in accordance with institutional disclosure policy.
        </p>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <Input
            label="Search Awards"
            placeholder="Award reference, tender title, or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select
            label="Department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            placeholder="All Departments"
            options={(deptsRes?.data || []).map((d) => ({ value: d.id, label: d.name }))}
          />
          <div className="flex justify-end">
            {(search || departmentId) && (
              <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setDepartmentId(''); }}>
                Clear Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <PageSkeleton />
      ) : awards.length === 0 ? (
        <EmptyState
          title="No published award notices match your search"
          description="Award notices appear here only after formal Approver authorization and publication."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {awards.map((award) => (
            <Card key={award.id} hover className="flex flex-col justify-between">
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded">
                    {award.awardReference}
                  </span>
                  <StatusBadge status="AWARD_PUBLISHED" />
                </div>
                <Link
                  to={`/awards/${award.id}`}
                  className="block text-base font-bold text-slate-900 hover:text-teal-700"
                >
                  {award.tenderTitle}
                </Link>
                <p className="text-xs text-slate-500 font-mono">Tender Ref: {award.tenderReference}</p>
                <div className="space-y-1.5 pt-2 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                    <span><strong>Winner:</strong> {award.winningVendorName || 'Authorized disclosure only'}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{award.departmentName}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Awarded {formatDate(award.awardDate)}</span>
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-base font-bold text-navy-900 tabular-nums">
                    {award.awardAmount ? formatCurrency(award.awardAmount, award.currency) : 'Undisclosed'}
                  </span>
                  <Link to={`/awards/${award.id}`}>
                    <Button size="xs" variant="outline">View Notice</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export function AwardDetailsPage() {
  const { id = '' } = useParams();
  const { data: award, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-award', id],
    queryFn: () => api.approvals.getPublicAwardById(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <div className="max-w-4xl mx-auto p-8"><PageSkeleton /></div>;
  if (isError || !award) return <div className="max-w-4xl mx-auto p-8"><ErrorState onRetry={() => void refetch()} /></div>;

  return (
    <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link to="/awards" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Public Award Notices
      </Link>

      <Card>
        <div className="bg-navy-950 text-white p-6 sm:p-8 rounded-t-xl">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="font-mono text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded">
              {award.awardReference}
            </span>
            <span className="font-mono text-xs text-slate-300">Tender: {award.tenderReference}</span>
          </div>
          <h1 className="text-2xl font-bold">{award.tenderTitle}</h1>
          <p className="text-xs text-slate-300 mt-2">
            {award.departmentName} · {award.categoryName}
          </p>
        </div>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Winning Supplier</p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {award.winningVendorName || 'Protected by Policy'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Authorized Award Amount</p>
              <p className="text-lg font-bold text-navy-900 mt-1 tabular-nums">
                {award.awardAmount ? formatCurrency(award.awardAmount, award.currency) : 'Undisclosed'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Award Date</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{formatDate(award.awardDate)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Published Award Rationale
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{award.rationaleSummary}</p>
          </div>

          {award.conditions && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Award Conditions
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">{award.conditions}</p>
            </div>
          )}

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>
              This public notice was authorized and published on {formatDate(award.publishedAt || award.awardDate, true)}.
              {award.contractCreated ? ' A formal university contract has been executed.' : ''}
            </span>
          </div>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
