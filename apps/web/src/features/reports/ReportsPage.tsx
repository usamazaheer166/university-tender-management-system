import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, ExternalLink, FileSpreadsheet, FileText, Search } from 'lucide-react';
import type { ReportSummaryRow } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  ErrorState,
  Input,
  PageTransition,
  StatusBadge,
  Tabs,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { downloadTextFile, formatCurrency, formatDate } from '@/lib/utils';

const REPORT_TABS = [
  { id: 'tender-register', label: '1. Tender Register' },
  { id: 'vendor-participation', label: '2. Vendor Participation' },
  { id: 'bid-receipt-register', label: '3. Bid Receipt Register' },
  { id: 'evaluation-summary', label: '4. Evaluation Summary' },
  { id: 'award-register', label: '5. Award Register' },
  { id: 'contract-status', label: '6. Contract Status' },
  { id: 'audit-activity', label: '7. Audit Activity' },
];

export function ReportsAnalyticsPage() {
  const { toast } = useToast();
  const [reportType, setReportType] = useState('tender-register');
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['report', reportType, search],
    queryFn: () => api.reports.getReport(reportType, { search: search || undefined, pageSize: 25 }),
  });

  const rows = data?.data || [];

  const statusChartData = Object.entries(
    rows.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {}),
  ).map(([status, count]) => ({ status, count }));

  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    setExporting(format);
    try {
      const res = await api.reports.exportReport(reportType, format, { search: search || undefined });
      if (format === 'csv') {
        const header = 'Reference,Title,Department,Category,Status,Date,Amount,Metric\n';
        const body = rows
          .map(
            (r) =>
              `"${r.reference}","${r.title.replace(/"/g, '""')}","${r.department}","${r.category}","${r.status}","${r.date}","${r.amount || ''}","${r.metricValue || ''}"`,
          )
          .join('\n');
        downloadTextFile(res.fileName, header + body);
      }
      toast({
        tone: 'success',
        title: `Authorized ${format.toUpperCase()} Report Ready`,
        description: `Generated ${res.fileName} scoped strictly to your role permissions.`,
      });
    } finally {
      setExporting(null);
    }
  };

  const columns: ColumnDef<ReportSummaryRow>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => <span className="font-mono text-xs font-semibold text-navy-900">{r.reference}</span>,
    },
    {
      key: 'title',
      header: 'Record / Summary',
      render: (r) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">{r.department} · {r.category}</p>
        </div>
      ),
    },
    {
      key: 'metric',
      header: 'Key Metric',
      render: (r) => <span className="text-xs font-medium text-slate-800">{r.metricValue || '—'}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (r) => <span className="text-xs font-semibold tabular-nums">{r.amount ? formatCurrency(r.amount) : '—'}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (r) => <span className="text-xs text-slate-500 tabular-nums">{formatDate(r.date)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'drill',
      header: '',
      align: 'right',
      render: (r) =>
        r.linkUrl ? (
          <Link to={r.linkUrl}>
            <Button size="xs" variant="ghost" rightIcon={<ExternalLink className="h-3 w-3" />}>
              Drill Down
            </Button>
          </Link>
        ) : null,
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Reports & Procurement Analytics"
        description="Permission-scoped institutional registers with interactive visualizations, source drill-downs, and CSV/Excel/PDF export."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="xs" variant="outline" loading={exporting === 'csv'} leftIcon={<Download className="h-3.5 w-3.5" />} onClick={() => void handleExport('csv')}>
              Export CSV
            </Button>
            <Button size="xs" variant="outline" loading={exporting === 'xlsx'} leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />} onClick={() => void handleExport('xlsx')}>
              Export Excel
            </Button>
            <Button size="xs" variant="primary" loading={exporting === 'pdf'} leftIcon={<FileText className="h-3.5 w-3.5" />} onClick={() => void handleExport('pdf')}>
              Export PDF
            </Button>
          </div>
        }
      />

      <Tabs activeTab={reportType} onChange={setReportType} tabs={REPORT_TABS} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Status Distribution" description={`Filtered records: ${rows.length}`} />
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B192C" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Filter & Governance Scope" />
          <CardContent className="space-y-4">
            <Input
              label="Search Report Records"
              placeholder="Reference, title, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 leading-relaxed">
              <Badge tone="navy" className="mb-1.5">Confidentiality Filter Active</Badge>
              <p>Reports and exports strictly reflect backend RBAC scope and never expose unsealed competitor bids.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable data={rows} columns={columns} keyExtractor={(r) => r.id} loading={isLoading} />
      )}
    </PageTransition>
  );
}
