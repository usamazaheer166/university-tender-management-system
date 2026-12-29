import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Eye,
  Lock,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Tags,
} from 'lucide-react';
import type { AuditLogEntry, AuditSeverity, PermissionCode, RoleDefinition } from '@utms/shared-types';
import { api } from '@/services/adapters';
import { ALL_PERMISSIONS } from '@/services/mocks/seedData';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  ErrorState,
  InlineBanner,
  Input,
  Modal,
  PageSkeleton,
  PageTransition,
  Select,
  StatusBadge,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';

export function AdminRolesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selectedRole, setSelectedRole] = useState<RoleDefinition | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => api.users.listRoles(),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, permissions }: { id: string; permissions: PermissionCode[] }) =>
      api.users.updateRole(id, { permissions }),
    onSuccess: (updated) => {
      setSelectedRole(updated);
      void qc.invalidateQueries({ queryKey: ['admin-roles'] });
      toast({ tone: 'success', title: 'Role Permissions Updated' });
    },
  });

  const createMut = useMutation({
    mutationFn: () => api.users.createRole({ name: newName, code: newCode, description: newDesc, permissions: ['tenders:read', 'notifications:read'] }),
    onSuccess: () => {
      setCreateOpen(false);
      setNewName('');
      setNewCode('');
      setNewDesc('');
      void qc.invalidateQueries({ queryKey: ['admin-roles'] });
      toast({ tone: 'success', title: 'Custom Role Created' });
    },
  });

  if (isLoading) return <PageSkeleton />;
  const activeRole = selectedRole || roles[0];

  const togglePermission = (perm: PermissionCode) => {
    if (!activeRole) return;
    const exists = activeRole.permissions.includes(perm);
    const next = exists
      ? activeRole.permissions.filter((p) => p !== perm)
      : [...activeRole.permissions, perm];
    updateMut.mutate({ id: activeRole.id, permissions: next });
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Roles & Permissions Matrix"
        description="Uses the agreed backend permission taxonomy. All permission checks are enforced server-side."
        actions={
          <Button variant="accent" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create Role
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5">
          {roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRole(r)}
              className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                activeRole?.id === r.id ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">{r.name}</span>
                <Badge tone="slate">{r.userCount} users</Badge>
              </div>
              <p className="font-mono text-[11px] text-slate-500 mt-0.5">{r.code}</p>
              <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{r.description}</p>
            </button>
          ))}
        </div>

        {activeRole && (
          <Card className="lg:col-span-2">
            <CardHeader
              title={`Permission Matrix: ${activeRole.name}`}
              description={`${activeRole.permissions.length} of ${ALL_PERMISSIONS.length} backend permissions granted`}
              action={<Badge tone="navy"><ShieldCheck className="h-3 w-3" /> {activeRole.isSystem ? 'System Role' : 'Custom Role'}</Badge>}
            />
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_PERMISSIONS.map((perm) => {
                  const granted = activeRole.permissions.includes(perm);
                  return (
                    <label
                      key={perm}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                        granted ? 'border-teal-300 bg-teal-50/50 text-navy-900' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <span className="font-mono">{perm}</span>
                      <input
                        type="checkbox"
                        checked={granted}
                        onChange={() => togglePermission(perm)}
                        className="rounded border-slate-300 text-teal-600"
                      />
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Scoped Role"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={!newName.trim() || !newCode.trim()} loading={createMut.isPending} onClick={() => createMut.mutate()}>
              Create Role
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Input label="Role Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g., Internal Auditor" />
          <Input label="Role Code" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="INTERNAL_AUDITOR" />
          <Input label="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
        </div>
      </Modal>
    </PageTransition>
  );
}

export function AdminDepartmentsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [headName, setHeadName] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState('1000000.00');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: () => api.departments.list({ pageSize: 50 }),
  });

  const createMut = useMutation({
    mutationFn: () => api.departments.create({ name, code, headName, contactEmail: email, annualBudgetAllocated: budget }),
    onSuccess: () => {
      setOpen(false);
      setName('');
      setCode('');
      setHeadName('');
      setEmail('');
      void qc.invalidateQueries({ queryKey: ['admin-departments'] });
      toast({ tone: 'success', title: 'Department Created' });
    },
  });

  if (isLoading) return <PageSkeleton />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="University Departments"
        description="Manage faculties, operational departments, budget allocations, and assigned procurement representatives."
        actions={
          <Button variant="accent" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Department
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(data?.data || []).map((d) => (
          <Card key={d.id} hover>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-navy-900 bg-navy-50 px-2.5 py-0.5 rounded">{d.code}</span>
                <Badge tone={d.isActive ? 'emerald' : 'slate'}>{d.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-teal-600 shrink-0" />
                {d.name}
              </h3>
              <p className="text-slate-600">Head: <strong>{d.headName}</strong> · {d.contactEmail}</p>
              <p className="text-slate-600">Representatives: {d.representativeNames.join(', ') || 'Unassigned'}</p>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="font-semibold text-navy-900 tabular-nums">
                  Budget: {formatCurrency(d.annualBudgetAllocated, d.currency)}
                </span>
                <span className="text-slate-500">
                  {d.activeRequestsCount} requests · {d.activeTendersCount} tenders
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create University Department"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={!name.trim() || !code.trim()} loading={createMut.isPending} onClick={() => createMut.mutate()}>
              Create Department
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-3">
            <Input label="Code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="CHEM" />
            <div className="col-span-2"><Input label="Department Name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
          </div>
          <Input label="Department Head" value={headName} onChange={(e) => setHeadName(e.target.value)} />
          <Input label="Contact Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Annual Budget (USD)" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </div>
      </Modal>
    </PageTransition>
  );
}

export function AdminCategoriesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.departments.listCategories(),
  });

  const createMut = useMutation({
    mutationFn: () => api.departments.createCategory({ code, name, description }),
    onSuccess: () => {
      setOpen(false);
      setCode('');
      setName('');
      setDescription('');
      void qc.invalidateQueries({ queryKey: ['admin-categories'] });
      toast({ tone: 'success', title: 'Tender Category Created' });
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.departments.updateCategory(id, { isActive }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-categories'] }),
  });

  if (isLoading) return <PageSkeleton />;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Tender Categories"
        description="Maintain procurement classification codes used by departments, tenders, and supplier profiles."
        actions={
          <Button variant="accent" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Category
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <Card key={c.id}>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded">{c.code}</span>
                <Badge tone={c.isActive ? 'emerald' : 'slate'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Tags className="h-4 w-4 text-navy-700" /> {c.name}
              </h3>
              <p className="text-slate-600 leading-relaxed">{c.description}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-slate-500">{c.tenderCount} tenders</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => toggleMut.mutate({ id: c.id, isActive: !c.isActive })}
                >
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Tender Category"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={!name.trim() || !code.trim()} loading={createMut.isPending} onClick={() => createMut.mutate()}>Create</Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Input label="Category Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MED" />
          <Input label="Category Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </Modal>
    </PageTransition>
  );
}

export function AdminSettingsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => api.departments.getSettings(),
  });

  const [form, setForm] = useState(settings);
  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const saveMut = useMutation({
    mutationFn: () => api.departments.updateSettings(form || {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-settings'] });
      toast({ tone: 'success', title: 'System Settings Saved', description: 'Institutional configuration updated.' });
    },
  });

  if (isLoading || !form) return <PageSkeleton />;

  return (
    <PageTransition className="max-w-4xl space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure backend-supported reference formats, timezone policy, upload constraints, workflow rules, and notification templates."
        actions={
          <Button variant="accent" size="sm" loading={saveMut.isPending} onClick={() => saveMut.mutate()} leftIcon={<Save className="h-4 w-4" />}>
            Save Settings
          </Button>
        }
      />

      <Card>
        <CardHeader title="General & Reference Numbering" />
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="University Name" value={form.universityName} onChange={(e) => setForm({ ...form, universityName: e.target.value })} />
          <Input label="Procurement Office Email" value={form.procurementOfficeEmail} onChange={(e) => setForm({ ...form, procurementOfficeEmail: e.target.value })} />
          <Input label="Reference Number Format" value={form.referenceNumberFormat} onChange={(e) => setForm({ ...form, referenceNumberFormat: e.target.value })} hint="Tokens: {YYYY}, {SEQ:3}" />
          <Select
            label="Authoritative Server Timezone"
            value={form.timezone}
            onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            options={[
              { value: 'UTC', label: 'UTC (Recommended)' },
              { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
              { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
              { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT)' },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Document Upload Limits & Workflow Policy" />
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Maximum Upload File Size (MB)"
              type="number"
              min={5}
              max={100}
              value={form.maxUploadSizeMb}
              onChange={(e) => setForm({ ...form, maxUploadSizeMb: Number(e.target.value) })}
            />
            <Input
              label="Allowed File Extensions (Comma-separated)"
              value={form.allowedFileTypes.join(', ')}
              onChange={(e) => setForm({ ...form, allowedFileTypes: e.target.value.split(',').map((s) => s.trim()) })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            {[
              { key: 'twoEnvelopeDefault', label: 'Default to Two-Envelope Sealed Bidding' },
              { key: 'allowBidWithdrawalBeforeDeadline', label: 'Allow Vendor Bid Withdrawal Before Deadline' },
              { key: 'requireTenderApprovalBeforePublish', label: 'Require Executive Approval Before Publishing Tender' },
              { key: 'publicAwardAmountsVisible', label: 'Publish Award Amounts on Public Award Notices' },
            ].map((toggle) => (
              <label key={toggle.key} className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form[toggle.key as keyof typeof form])}
                  onChange={(e) => setForm({ ...form, [toggle.key]: e.target.checked })}
                  className="rounded border-slate-300 text-teal-600"
                />
                <span className="font-medium text-slate-800">{toggle.label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Notification Email Templates" />
        <CardContent className="divide-y divide-slate-100 p-0">
          {form.notificationTemplates.map((tpl, idx) => (
            <div key={tpl.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-slate-900">{tpl.name}</p>
                <p className="text-slate-500 font-mono text-[11px]">{tpl.subject}</p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tpl.enabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notificationTemplates: form.notificationTemplates.map((x, i) =>
                        i === idx ? { ...x, enabled: e.target.checked } : x,
                      ),
                    })
                  }
                  className="rounded border-slate-300 text-teal-600"
                />
                <span>{tpl.enabled ? 'Enabled' : 'Disabled'}</span>
              </label>
            </div>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}

export function AdminAuditLogsPage() {
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<string>('');
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-audit-logs', { search, severity }],
    queryFn: () =>
      api.reports.listAuditLogs({
        search: search || undefined,
        severity: (severity || undefined) as AuditSeverity | undefined,
        pageSize: 25,
      }),
  });

  const columns: ColumnDef<AuditLogEntry>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (a) => <span className="font-mono text-xs text-slate-600 tabular-nums">{formatDate(a.timestamp, true)}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (a) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{a.actorName}</p>
          <p className="text-[11px] text-slate-500">{a.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action & Entity',
      render: (a) => (
        <div className="text-xs">
          <p className="font-mono font-semibold text-navy-900">{a.action}</p>
          <p className="text-slate-600 truncate max-w-md">{a.summary}</p>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (a) => <StatusBadge status={a.severity} />,
    },
    {
      key: 'inspect',
      header: '',
      align: 'right',
      render: (a) => (
        <Button size="xs" variant="outline" leftIcon={<Eye className="h-3 w-3" />} onClick={() => setSelected(a)}>
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Immutable Audit Logs"
        description="Append-only security and procurement event ledger. Edit and delete actions are permanently prohibited."
        badge={<Badge tone="navy"><Lock className="h-3 w-3" /> Read-Only Ledger</Badge>}
      />

      <InlineBanner
        tone="info"
        message="Audit entries are append-only from normal application workflows. Every login, tender change, bid receipt, evaluation, and approval is preserved."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <Input placeholder="Search actor, action, entity ref, or summary..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
        <Select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          placeholder="All Severities"
          options={[
            { value: 'INFO', label: 'Info' },
            { value: 'WARNING', label: 'Warning' },
            { value: 'CRITICAL', label: 'Critical' },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          keyExtractor={(a) => a.id}
          loading={isLoading}
          mobileCard={(a) => (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="font-mono font-semibold text-navy-900">{a.action}</span>
                <StatusBadge status={a.severity} />
              </div>
              <p className="text-slate-600">{a.summary}</p>
              <p className="text-[11px] text-slate-400">{a.actorName} · {formatDate(a.timestamp, true)}</p>
            </div>
          )}
        />
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Audit Event Detail (Read-Only)"
        description={selected ? `${selected.action} · ${formatDate(selected.timestamp, true)}` : ''}
      >
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div><span className="text-slate-500">Actor</span><p className="font-semibold mt-0.5">{selected.actorName} ({selected.actorRole})</p></div>
              <div><span className="text-slate-500">Entity</span><p className="font-mono font-semibold mt-0.5">{selected.entityType} · {selected.entityRef || selected.entityId}</p></div>
              <div><span className="text-slate-500">IP Address</span><p className="font-mono mt-0.5">{selected.ipAddress || 'Internal'}</p></div>
              <div><span className="text-slate-500">Severity</span><div className="mt-0.5"><StatusBadge status={selected.severity} /></div></div>
            </div>
            <div>
              <p className="font-semibold text-slate-700 mb-1">Event Summary</p>
              <p className="text-slate-600">{selected.summary}</p>
            </div>
            {selected.metadata && (
              <div>
                <p className="font-semibold text-slate-700 mb-1">Structured Metadata</p>
                <pre className="rounded-lg bg-navy-950 text-teal-300 p-3 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(selected.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
