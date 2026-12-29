import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { Tender } from '@utms/shared-types';
import { api } from '@/services/adapters';
import {
  Badge,
  Button,
  Card,
  CardContent,
  DataTable,
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
  Select,
  SpotlightCard,
  StatusBadge,
  TableSkeleton,
  type ColumnDef,
} from '@/components/ui';
import {
  formatDate,
  formatDeadlineCountdown,
  isRecentlyPublished,
} from '@/lib/utils';

export function TenderListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('published');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const { data: departmentsRes } = useQuery({
    queryKey: ['departments-list'],
    queryFn: () => api.departments.list({ pageSize: 50 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories-list'],
    queryFn: () => api.departments.listCategories(),
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public-tenders', { search, departmentId, categoryId, status, dateFrom, dateTo, sortBy, sortOrder, page }],
    queryFn: () =>
      api.tenders.listPublic({
        search: search || undefined,
        departmentId: departmentId || undefined,
        categoryId: categoryId || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sortBy,
        sortOrder,
        page,
        pageSize: 9,
      }),
  });

  const clearFilters = () => {
    setSearch('');
    setDepartmentId('');
    setCategoryId('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setSortBy('published');
    setSortOrder('desc');
    setPage(1);
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(search || departmentId || categoryId || status || dateFrom || dateTo);
  const tenders = data?.data || [];

  const columns: ColumnDef<Tender>[] = [
    {
      key: 'referenceNumber',
      header: 'Reference',
      render: (t) => (
        <span className="font-mono text-xs font-semibold text-navy-900">{t.referenceNumber}</span>
      ),
    },
    {
      key: 'title',
      header: 'Tender Title',
      render: (t) => (
        <div className="min-w-[220px]">
          <Link to={`/tenders/${t.id}`} className="font-semibold text-slate-900 hover:text-teal-700">
            {t.title}
          </Link>
          <p className="text-xs text-slate-500 mt-0.5">{t.departmentName}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (t) => <span className="text-xs text-slate-600">{t.categoryName}</span>,
    },
    {
      key: 'published',
      header: 'Published',
      sortable: true,
      render: (t) => <span className="text-xs tabular-nums">{formatDate(t.publicationDate)}</span>,
    },
    {
      key: 'deadline',
      header: 'Submission Deadline',
      sortable: true,
      render: (t) => {
        const cd = formatDeadlineCountdown(t.submissionDeadline);
        return (
          <div className="text-xs tabular-nums">
            <p className="font-medium text-slate-900">{formatDate(t.submissionDeadline)}</p>
            {t.status === 'OPEN' && (
              <p className={cd.isUrgent ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                {cd.label}
              </p>
            )}
          </div>
        );
      },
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
        <Link to={`/tenders/${t.id}`}>
          <Button size="xs" variant="outline">
            View Details
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <Badge tone="teal" className="mb-2">Public Procurement Notices</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Active & Historical Tenders</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search published university procurement opportunities. Drafts and confidential bid files are never publicly exposed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'cards' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <Card className="mb-6">
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Input
              label="Search Title or Reference"
              placeholder="e.g., UNI/PROC/2026 or Wi-Fi..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="h-4 w-4" />}
            />
            <Select
              label="Department"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              placeholder="All Departments"
              options={(departmentsRes?.data || []).map((d) => ({ value: d.id, label: d.name }))}
            />
            <Select
              label="Procurement Category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              placeholder="All Categories"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Tender Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              placeholder="All Public Statuses"
              options={[
                { value: 'OPEN', label: 'Open for Bidding' },
                { value: 'CLOSED', label: 'Closed' },
                { value: 'UNDER_EVALUATION', label: 'Under Evaluation' },
                { value: 'PENDING_AWARD_APPROVAL', label: 'Pending Award Approval' },
                { value: 'AWARDED', label: 'Awarded' },
                { value: 'CONTRACT_ACTIVE', label: 'Contract Active' },
                { value: 'COMPLETED', label: 'Completed' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
            <Input
              label="Published From"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <Input
              label="Submission Deadline Before"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            <Select
              label="Sort By"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split(':') as [string, 'asc' | 'desc'];
                setSortBy(sb);
                setSortOrder(so);
              }}
              options={[
                { value: 'published:desc', label: 'Most Recently Published' },
                { value: 'deadline:asc', label: 'Closing Soonest First' },
                { value: 'deadline:desc', label: 'Latest Deadline First' },
              ]}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5" />
                {data?.pagination.totalItems ?? 0} tenders found
              </span>
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearFilters}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not fetch tender listings.'}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <Card>
          <TableSkeleton rows={6} />
        </Card>
      ) : tenders.length === 0 ? (
        <EmptyState
          title="No tenders match your filter criteria"
          description="Try broadening your keyword search, clearing department or category filters, or checking historical awards."
          action={
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Reset All Filters
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <DataTable
          data={tenders}
          columns={columns}
          keyExtractor={(t) => t.id}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(key) => {
            if (sortBy === key) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
            else {
              setSortBy(key);
              setSortOrder('asc');
            }
          }}
          pagination={
            data?.pagination
              ? { ...data.pagination, onPageChange: (p) => setPage(p) }
              : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tenders.map((t) => {
              const cd = formatDeadlineCountdown(t.submissionDeadline);
              const recent = isRecentlyPublished(t.publicationDate);
              return (
                <SpotlightCard key={t.id} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-semibold text-navy-900 bg-navy-50 px-2.5 py-1 rounded">
                        {t.referenceNumber}
                      </span>
                      <StatusBadge status={t.status} />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {t.status === 'OPEN' && cd.isUrgent && (
                        <Badge tone="amber">Closing Soon · {cd.label}</Badge>
                      )}
                      {recent && <Badge tone="blue">Recently Published</Badge>}
                    </div>
                    <Link
                      to={`/tenders/${t.id}`}
                      className="text-base font-bold text-slate-900 hover:text-teal-700 transition-colors line-clamp-2"
                    >
                      {t.title}
                    </Link>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{t.description}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span className="truncate pr-2">{t.departmentName}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> Pub: {formatDate(t.publicationDate)}
                      </span>
                      <span>
                        Due: <strong className="text-slate-900">{formatDate(t.submissionDeadline)}</strong>
                      </span>
                    </div>
                    <div className="pt-2">
                      <Link to={`/tenders/${t.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          View Tender Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
          {data?.pagination && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-slate-600 px-3">
                Page {page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </PageTransition>
  );
}
