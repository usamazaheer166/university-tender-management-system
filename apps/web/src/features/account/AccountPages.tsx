import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bell,
  CheckCheck,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  KeyRound,
  Search,
  Shield,
  Smartphone,
  User,
} from 'lucide-react';
import type { DocumentItem, NotificationPreference } from '@utms/shared-types';
import { changePasswordSchema, type ChangePasswordFormValues } from '@utms/validation';
import { api } from '@/services/adapters';
import { requestMobilePushPermission } from '@/services/native/capacitor';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  EmptyState,
  FileUploadDropzone,
  Input,
  PageSkeleton,
  PageTransition,
  StatusBadge,
  Tabs,
  useToast,
  type ColumnDef,
} from '@/components/ui';
import { formatDate, formatFileSize, humanizeEnum } from '@/lib/utils';

export function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState('profile');
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');

  const updateProfileMut = useMutation({
    mutationFn: () => api.auth.updateProfile({ firstName, lastName, phone, jobTitle }),
    onSuccess: async () => {
      await refreshUser();
      toast({ tone: 'success', title: 'Profile Updated', description: 'Account profile saved successfully.' });
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({ resolver: zodResolver(changePasswordSchema) });

  const onChangePassword = async (vals: ChangePasswordFormValues) => {
    await api.auth.changePassword({ currentPassword: vals.currentPassword, newPassword: vals.newPassword });
    reset();
    toast({ tone: 'success', title: 'Password Changed', description: 'Your password has been updated.' });
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Profile & Account Settings"
        description="Manage personal details, password security, and institutional role scope."
        badge={user && <StatusBadge status={user.status} />}
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'profile', label: 'Profile Information', icon: <User className="h-3.5 w-3.5" /> },
          { id: 'security', label: 'Change Password', icon: <KeyRound className="h-3.5 w-3.5" /> },
          { id: 'access', label: 'Assigned Roles & Scope', icon: <Shield className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === 'profile' && (
        <Card className="max-w-2xl">
          <CardHeader title="Edit Profile" description="Keep your institutional or supplier contact details current." />
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <Input label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Email Address" value={user?.email || ''} disabled hint="Contact Admin to change verified email" />
              <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <Input label="Job Title / Position" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            <div className="pt-2">
              <Button loading={updateProfileMut.isPending} onClick={() => updateProfileMut.mutate()}>
                Save Profile Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'security' && (
        <Card className="max-w-lg">
          <CardHeader title="Change Password" description="Use at least 8 characters including uppercase letters and numbers." />
          <CardContent>
            <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
              <Input label="Current Password" type="password" error={errors.currentPassword?.message} {...register('currentPassword')} />
              <Input label="New Password" type="password" error={errors.newPassword?.message} {...register('newPassword')} />
              <Input label="Confirm New Password" type="password" error={errors.confirmNewPassword?.message} {...register('confirmNewPassword')} />
              <Button type="submit" loading={isSubmitting}>Update Password</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'access' && user && (
        <Card className="max-w-3xl">
          <CardHeader title="RBAC Roles & Backend-Assigned Permissions" description="Permissions are authoritative from the server and audited." />
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {user.roles.map((r) => (
                <Badge key={r} tone="navy">{humanizeEnum(r)}</Badge>
              ))}
              {user.departmentName && <Badge tone="teal">Dept: {user.departmentName}</Badge>}
              {user.vendorName && <Badge tone="emerald">Vendor: {user.vendorName}</Badge>}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Active Permission Grants ({user.permissions.length})</p>
              <div className="flex flex-wrap gap-1.5">
                {user.permissions.map((perm) => (
                  <span key={perm} className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </PageTransition>
  );
}

export function NotificationsCenterPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<'inbox' | 'preferences'>('inbox');
  const [filterUnread, setFilterUnread] = useState(false);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications.list(),
  });

  const { data: prefs = [] } = useQuery({
    queryKey: ['notification-prefs'],
    queryFn: () => api.notifications.getPreferences(),
  });

  const [localPrefs, setLocalPrefs] = useState<NotificationPreference[]>([]);
  const activePrefs = localPrefs.length ? localPrefs : prefs;

  const markReadMut = useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMut = useMutation({
    mutationFn: () => api.notifications.markAllRead(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      toast({ tone: 'success', title: 'All caught up', description: 'All notifications marked as read.' });
    },
  });

  const savePrefsMut = useMutation({
    mutationFn: (next: NotificationPreference[]) => api.notifications.updatePreferences(next),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notification-prefs'] });
      toast({ tone: 'success', title: 'Preferences Saved', description: 'Notification channels updated.' });
    },
  });

  const togglePref = (eventType: string, channel: 'inApp' | 'email' | 'push') => {
    const next = activePrefs.map((p) =>
      p.eventType === eventType ? { ...p, [channel]: !p[channel] } : p,
    );
    setLocalPrefs(next);
  };

  const unreadCount = items.filter((n) => !n.isRead).length;
  const visible = filterUnread ? items.filter((n) => !n.isRead) : items;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Notification Center"
        description="Stay informed on tender publications, amendments, deadlines, receipts, and workflow decisions. Competitor bid contents are never included."
        badge={<Badge tone="teal">{unreadCount} Unread</Badge>}
        actions={
          unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              loading={markAllMut.isPending}
              onClick={() => markAllMut.mutate()}
              leftIcon={<CheckCheck className="h-4 w-4" />}
            >
              Mark All as Read
            </Button>
          )
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as 'inbox' | 'preferences')}
        tabs={[
          { id: 'inbox', label: 'Notification History', count: items.length, icon: <Bell className="h-3.5 w-3.5" /> },
          { id: 'preferences', label: 'Channel Preferences', icon: <Smartphone className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === 'inbox' ? (
        isLoading ? (
          <PageSkeleton />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Button
                size="xs"
                variant={!filterUnread ? 'primary' : 'outline'}
                onClick={() => setFilterUnread(false)}
              >
                All ({items.length})
              </Button>
              <Button
                size="xs"
                variant={filterUnread ? 'primary' : 'outline'}
                onClick={() => setFilterUnread(true)}
              >
                Unread ({unreadCount})
              </Button>
            </div>

            {visible.length === 0 ? (
              <EmptyState title="No notifications" description="You have no unread alerts at this time." />
            ) : (
              <div className="space-y-2.5">
                {visible.map((n) => (
                  <Card
                    key={n.id}
                    className={n.isRead ? 'opacity-85' : 'border-l-4 border-l-teal-600'}
                  >
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={n.isRead ? 'slate' : 'teal'}>{humanizeEnum(n.eventType)}</Badge>
                          <span className="text-[11px] text-slate-500">{formatDate(n.createdAt, true)}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {n.linkUrl && (
                          <Link to={n.linkUrl}>
                            <Button size="xs" variant="outline" rightIcon={<ExternalLink className="h-3 w-3" />}>
                              Open Record
                            </Button>
                          </Link>
                        )}
                        {!n.isRead && (
                          <Button size="xs" variant="ghost" onClick={() => markReadMut.mutate(n.id)}>
                            Mark Read
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )
      ) : (
        <Card>
          <CardHeader
            title="Notification Channels by Event Type"
            description="Configure in-app, email, and Capacitor mobile push delivery."
            action={
              <Button
                size="xs"
                variant="outline"
                onClick={async () => {
                  const res = await requestMobilePushPermission();
                  toast({
                    tone: res === 'granted' ? 'success' : 'info',
                    title: 'Mobile Push Status',
                    description:
                      res === 'unsupported'
                        ? 'Push permission applies when running inside the Capacitor Android/iOS app.'
                        : `Native push permission: ${res}.`,
                  });
                }}
              >
                Enable Mobile Push
              </Button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Event Type</th>
                  <th className="px-5 py-3 text-center">In-App</th>
                  <th className="px-5 py-3 text-center">Email</th>
                  <th className="px-5 py-3 text-center">Mobile Push</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activePrefs.map((pref) => (
                  <tr key={pref.eventType}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{pref.label}</td>
                    {(['inApp', 'email', 'push'] as const).map((ch) => (
                      <td key={ch} className="px-5 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={pref[ch]}
                          onChange={() => togglePref(pref.eventType, ch)}
                          aria-label={`${pref.label} ${ch}`}
                          className="h-4 w-4 rounded border-slate-300 text-teal-600 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CardContent className="border-t border-slate-100 flex justify-end">
            <Button loading={savePrefsMut.isPending} onClick={() => savePrefsMut.mutate(activePrefs)}>
              Save Preferences
            </Button>
          </CardContent>
        </Card>
      )}
    </PageTransition>
  );
}

export function DocumentsCenterPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['documents', search],
    queryFn: () => api.documents.list({ search: search || undefined, pageSize: 20 }),
  });

  const handleDownload = async (doc: DocumentItem) => {
    try {
      const signed = await api.documents.getSignedDownloadUrl(doc.id);
      toast({
        tone: 'success',
        title: 'Authorized Signed Link Generated',
        description: `${doc.fileName} download authorized (expires in ${signed.expiresInSeconds}s). Access event logged.`,
      });
    } catch (err) {
      toast({
        tone: 'error',
        title: 'Access Denied',
        description: err instanceof Error ? err.message : 'Unable to download document.',
      });
    }
  };

  const columns: ColumnDef<DocumentItem>[] = [
    {
      key: 'fileName',
      header: 'Document',
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-navy-700 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-slate-900">{d.fileName}</p>
            <p className="text-[11px] text-slate-500">
              v{d.version} · {formatFileSize(d.sizeBytes)} · {humanizeEnum(d.documentType)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'entity',
      header: 'Related Record',
      render: (d) => (
        <span className="font-mono text-xs text-slate-700">
          {d.relatedEntityRef || `${d.relatedEntityType}#${d.relatedEntityId.slice(-4)}`}
        </span>
      ),
    },
    {
      key: 'scope',
      header: 'Access Scope',
      render: (d) => (
        <Badge tone={d.accessScope === 'PUBLIC' ? 'emerald' : 'navy'}>
          {humanizeEnum(d.accessScope)}
        </Badge>
      ),
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      render: (d) => (
        <div className="text-xs">
          <p>{formatDate(d.uploadedAt)}</p>
          <p className="text-[11px] text-slate-500">{d.uploadedByName}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (d) => (
        <Button size="xs" variant="outline" leftIcon={<Download className="h-3 w-3" />} onClick={() => void handleDownload(d)}>
          Download
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Document Repository"
        description="Private object-storage document metadata, versions, access scopes, and backend-authorized downloads."
      />

      <Card>
        <CardHeader title="Upload Authorized Document" description="Files are validated for MIME type, size, and malware scanning before storage." />
        <CardContent>
          <FileUploadDropzone
            label="Add Supporting File"
            onUploadFile={async (file, onProgress) => {
              const doc = await api.documents.uploadFile(
                file,
                {
                  relatedEntityType: 'TENDER',
                  relatedEntityId: 'tnd-1',
                  documentType: 'SUPPORTING_DOCUMENT',
                  accessScope: 'AUTHENTICATED',
                },
                onProgress,
              );
              void qc.invalidateQueries({ queryKey: ['documents'] });
              toast({ tone: 'success', title: 'Document Uploaded', description: `${doc.fileName} stored securely.` });
              return { id: doc.id, fileName: doc.fileName };
            }}
          />
        </CardContent>
      </Card>

      <div className="max-w-sm">
        <Input
          placeholder="Search files by name or reference..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <DataTable
        data={data?.data || []}
        columns={columns}
        keyExtractor={(d) => d.id}
        loading={isLoading}
        mobileCard={(d) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900 truncate">{d.fileName}</p>
              <Badge tone="navy">{humanizeEnum(d.accessScope)}</Badge>
            </div>
            <p className="text-[11px] text-slate-500">
              v{d.version} · {formatFileSize(d.sizeBytes)} · {formatDate(d.uploadedAt)}
            </p>
            <Button size="xs" variant="outline" onClick={() => void handleDownload(d)}>
              Authorized Download
            </Button>
          </div>
        )}
      />
    </PageTransition>
  );
}

export function HelpFaqPage() {
  const [query, setQuery] = useState('');
  const topics = [
    { category: 'Vendors', q: 'How do I complete vendor verification?', a: 'Navigate to Vendor Workspace → Verification Documents, upload your Business Registration, Tax Clearance, and applicable ISO/OEM certificates. Procurement Officers review documents and notify you upon approval.' },
    { category: 'Bidding', q: 'How does two-envelope bid submission work?', a: 'Technical and financial sections are kept strictly separated in the Bid Workspace. During evaluation, committee members score technical compliance first; financial proposals remain locked until authorized financial opening.' },
    { category: 'Departments', q: 'What happens when Procurement requests changes to my request?', a: 'Open your request from My Requests, review the Procurement Officer’s mandatory comment, attach requested documents or adjust specifications, and click Resubmit.' },
    { category: 'Committee', q: 'Why must I declare Conflict of Interest before scoring?', a: 'University procurement governance requires every assigned committee member to submit a signed Conflict-of-Interest declaration per tender before technical scoring forms unlock.' },
    { category: 'Security', q: 'How are bid deadlines enforced?', a: 'Deadlines are enforced server-side using the authoritative UTC server clock. Changing a device’s local clock will not allow late submissions.' },
    { category: 'Mobile', q: 'Can I use this platform on Android or iOS?', a: 'Yes. The same React application runs in mobile browsers and natively via Capacitor on Android/iOS with safe-area support, mobile navigation, file upload, and push notification handling.' },
  ].filter(
    (t) =>
      !query.trim() ||
      t.q.toLowerCase().includes(query.toLowerCase()) ||
      t.a.toLowerCase().includes(query.toLowerCase()) ||
      t.category.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <PageTransition className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <PageHeader
        title="Help Center & Procurement FAQ"
        description="Operational guidance for suppliers, university departments, committee evaluators, and approvers."
      />
      <Input
        placeholder="Search help articles (e.g., two-envelope, verification, deadline, mobile)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {topics.map((item) => (
          <Card key={item.q}>
            <CardContent className="p-5 space-y-2">
              <div className="flex items-center gap-2">
                <Badge tone="teal">{item.category}</Badge>
                <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageTransition>
  );
}
