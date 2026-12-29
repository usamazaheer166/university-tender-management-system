import type { RoleCode } from '@utms/shared-types';
import {
  LayoutDashboard,
  FileText,
  Inbox,
  PlusCircle,
  Building2,
  Users,
  ShieldCheck,
  Tags,
  Settings,
  ScrollText,
  Briefcase,
  FileCheck2,
  Scale,
  Gavel,
  Award,
  FileSignature,
  BarChart3,
  Bell,
  FolderOpen,
  UserCircle,
  HelpCircle,
  Bookmark,
  ClipboardCheck,
  LockOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  roles: RoleCode[];
  group: 'Workspace' | 'Procurement' | 'Operations' | 'Administration' | 'Account';
  mobilePrimary?: boolean;
}

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  // Super Admin
  { label: 'Admin Overview', to: '/admin', icon: LayoutDashboard, roles: ['SUPER_ADMIN'], group: 'Workspace', mobilePrimary: true },
  { label: 'Users', to: '/admin/users', icon: Users, roles: ['SUPER_ADMIN'], group: 'Administration', mobilePrimary: true },
  { label: 'Roles & Permissions', to: '/admin/roles', icon: ShieldCheck, roles: ['SUPER_ADMIN'], group: 'Administration' },
  { label: 'Departments', to: '/admin/departments', icon: Building2, roles: ['SUPER_ADMIN'], group: 'Administration' },
  { label: 'Vendors', to: '/admin/vendors', icon: Briefcase, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER'], group: 'Operations' },
  { label: 'Categories', to: '/admin/categories', icon: Tags, roles: ['SUPER_ADMIN'], group: 'Administration' },
  { label: 'System Settings', to: '/admin/settings', icon: Settings, roles: ['SUPER_ADMIN'], group: 'Administration' },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ScrollText, roles: ['SUPER_ADMIN'], group: 'Administration', mobilePrimary: true },

  // Procurement Officer
  { label: 'Procurement Overview', to: '/procurement', icon: LayoutDashboard, roles: ['PROCUREMENT_OFFICER'], group: 'Workspace', mobilePrimary: true },
  { label: 'Request Inbox', to: '/procurement/requests', icon: Inbox, roles: ['PROCUREMENT_OFFICER', 'SUPER_ADMIN'], group: 'Procurement', mobilePrimary: true },
  { label: 'Manage Tenders', to: '/procurement/tenders', icon: FileText, roles: ['PROCUREMENT_OFFICER', 'SUPER_ADMIN'], group: 'Procurement', mobilePrimary: true },
  { label: 'Create Tender', to: '/procurement/tenders/new', icon: PlusCircle, roles: ['PROCUREMENT_OFFICER', 'SUPER_ADMIN'], group: 'Procurement' },

  // Department Representative
  { label: 'Department Overview', to: '/department', icon: LayoutDashboard, roles: ['DEPARTMENT_REP'], group: 'Workspace', mobilePrimary: true },
  { label: 'New Request', to: '/department/requests/new', icon: PlusCircle, roles: ['DEPARTMENT_REP'], group: 'Procurement', mobilePrimary: true },
  { label: 'My Requests', to: '/department/requests', icon: Inbox, roles: ['DEPARTMENT_REP'], group: 'Procurement', mobilePrimary: true },

  // Vendor / Supplier
  { label: 'Vendor Dashboard', to: '/vendor', icon: LayoutDashboard, roles: ['VENDOR'], group: 'Workspace', mobilePrimary: true },
  { label: 'Browse Tenders', to: '/vendor/tenders', icon: FileText, roles: ['VENDOR'], group: 'Procurement', mobilePrimary: true },
  { label: 'My Bids', to: '/vendor/bids', icon: FileCheck2, roles: ['VENDOR'], group: 'Procurement', mobilePrimary: true },
  { label: 'Company Profile', to: '/vendor/profile', icon: Building2, roles: ['VENDOR'], group: 'Operations' },
  { label: 'Verification Docs', to: '/vendor/verification', icon: ShieldCheck, roles: ['VENDOR'], group: 'Operations' },
  { label: 'Saved Tenders', to: '/vendor/tenders?saved=true', icon: Bookmark, roles: ['VENDOR'], group: 'Procurement' },

  // Evaluation Committee
  { label: 'Committee Overview', to: '/committee', icon: LayoutDashboard, roles: ['COMMITTEE_MEMBER'], group: 'Workspace', mobilePrimary: true },
  { label: 'Assigned Tenders', to: '/committee/tenders', icon: ClipboardCheck, roles: ['COMMITTEE_MEMBER'], group: 'Procurement', mobilePrimary: true },
  { label: 'Conflict Declarations', to: '/committee/conflicts', icon: Scale, roles: ['COMMITTEE_MEMBER'], group: 'Procurement' },
  { label: 'Bid Opening Records', to: '/committee/opening', icon: LockOpen, roles: ['COMMITTEE_MEMBER', 'PROCUREMENT_OFFICER'], group: 'Procurement' },
  { label: 'Evaluations & Scoring', to: '/committee/evaluations', icon: Gavel, roles: ['COMMITTEE_MEMBER'], group: 'Procurement', mobilePrimary: true },

  // Approver
  { label: 'Approver Dashboard', to: '/approver', icon: LayoutDashboard, roles: ['APPROVER'], group: 'Workspace', mobilePrimary: true },
  { label: 'Pending Approvals', to: '/approver/queue', icon: ClipboardCheck, roles: ['APPROVER', 'SUPER_ADMIN'], group: 'Procurement', mobilePrimary: true },
  { label: 'Awards & Notices', to: '/approver/awards', icon: Award, roles: ['APPROVER', 'PROCUREMENT_OFFICER', 'SUPER_ADMIN'], group: 'Procurement', mobilePrimary: true },

  // Shared Operations
  { label: 'Contracts', to: '/contracts', icon: FileSignature, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'APPROVER', 'DEPARTMENT_REP', 'VENDOR'], group: 'Operations' },
  { label: 'Reports & Analytics', to: '/reports', icon: BarChart3, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'APPROVER', 'DEPARTMENT_REP'], group: 'Operations' },
  { label: 'Documents', to: '/documents', icon: FolderOpen, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_REP', 'VENDOR', 'COMMITTEE_MEMBER', 'APPROVER'], group: 'Operations' },

  // Account
  { label: 'Notifications', to: '/notifications', icon: Bell, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_REP', 'VENDOR', 'COMMITTEE_MEMBER', 'APPROVER'], group: 'Account', mobilePrimary: true },
  { label: 'Profile & Security', to: '/profile', icon: UserCircle, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_REP', 'VENDOR', 'COMMITTEE_MEMBER', 'APPROVER'], group: 'Account' },
  { label: 'Help & FAQ', to: '/help', icon: HelpCircle, roles: ['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_REP', 'VENDOR', 'COMMITTEE_MEMBER', 'APPROVER'], group: 'Account' },
];
