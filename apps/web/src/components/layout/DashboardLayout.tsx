import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { DASHBOARD_NAV_ITEMS, type NavItem } from '@/config/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/adapters';
import { BrandLogo } from './BrandLogo';
import { Badge, Modal } from '@/components/ui';
import { cn, humanizeEnum } from '@/lib/utils';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications.list(),
    enabled: Boolean(user),
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const visibleNav = useMemo(() => {
    if (!user) return [];
    return DASHBOARD_NAV_ITEMS.filter((item) =>
      item.roles.some((r) => user.roles.includes(r)),
    );
  }, [user]);

  const groupedNav = useMemo(() => {
    const groups: Record<string, NavItem[]> = {};
    visibleNav.forEach((item) => {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    });
    return groups;
  }, [visibleNav]);

  const mobileBottomNav = useMemo(() => {
    return visibleNav.filter((item) => item.mobilePrimary).slice(0, 4);
  }, [visibleNav]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredCommandItems = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return visibleNav;
    return visibleNav.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [commandQuery, visibleNav]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-navy-950 text-slate-300 border-r border-navy-900 shrink-0 transition-all duration-200 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="min-w-0">
            <BrandLogo dark compact={sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {Object.entries(groupedNav).map(([groupName, items]) => (
            <div key={groupName} className="space-y-1">
              {!sidebarCollapsed && (
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  {groupName}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to.split('/').length <= 2}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-150',
                        sidebarCollapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-teal-600/20 text-teal-300 border border-teal-500/30'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    {!sidebarCollapsed && item.to === '/notifications' && unreadCount > 0 && (
                      <span className="ml-auto rounded-full bg-teal-500 text-navy-950 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <Link
            to="/tenders"
            className={cn(
              'flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-colors',
              sidebarCollapsed && 'justify-center px-0',
            )}
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Public Tender Portal</span>}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={cn(
              'w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer',
              sidebarCollapsed && 'justify-center px-0',
            )}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3 safe-top">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2.5 h-9 w-64 md:w-80 rounded-lg border border-slate-200 bg-slate-50/80 px-3 text-xs text-slate-500 hover:border-slate-300 hover:bg-white transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left truncate">Quick jump to workspace screens...</span>
              <kbd className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <Badge tone="navy" className="hidden sm:inline-flex">
                {humanizeEnum(user.roles[0])}
              </Badge>
            )}
            <Link
              to="/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors"
            >
              <div className="h-7 w-7 rounded-full bg-navy-900 text-teal-300 text-xs font-bold flex items-center justify-center">
                {user?.firstName?.[0]}
                {user?.lastName?.[0]}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900 truncate max-w-[120px]">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[10px] text-slate-500 truncate max-w-[120px]">{user?.email}</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation (Capacitor & Small Viewports) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-bottom"
        >
          <div className="grid grid-cols-4 h-15">
            {mobileBottomNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.split('/').length <= 2}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
                      isActive ? 'text-teal-700 font-semibold' : 'text-slate-500',
                    )
                  }
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="truncate max-w-[72px]">{item.label.split(' ')[0]}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Mobile / Tablet Slide-Over Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-navy-950/60 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-72 max-w-[85vw] bg-navy-950 text-slate-200 flex flex-col h-full shadow-2xl safe-top safe-bottom"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
                <BrandLogo dark />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                {Object.entries(groupedNav).map(([groupName, items]) => (
                  <div key={groupName} className="space-y-1">
                    <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      {groupName}
                    </p>
                    {items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to.split('/').length <= 2}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium',
                              isActive
                                ? 'bg-teal-600/20 text-teal-300'
                                : 'text-slate-300 hover:bg-white/5 hover:text-white',
                            )
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="p-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Command Palette (Linear-style Cmd+K navigation) */}
      <Modal
        open={commandOpen}
        onClose={() => {
          setCommandOpen(false);
          setCommandQuery('');
        }}
        title="Quick Navigation"
        description="Jump directly to any authorized module in your workspace."
        size="sm"
      >
        <div className="space-y-3">
          <input
            type="text"
            autoFocus
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            placeholder="Search screens (e.g., tenders, bids, audit, contracts)..."
            className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
          />
          <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {filteredCommandItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      setCommandOpen(false);
                      setCommandQuery('');
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-teal-700" />
                      <span className="text-sm font-medium text-slate-900">{item.label}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{item.group}</span>
                  </button>
                </li>
              );
            })}
            {filteredCommandItems.length === 0 && (
              <li className="py-6 text-center text-xs text-slate-500">No matching screens found.</li>
            )}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
