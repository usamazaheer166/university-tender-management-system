import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, ArrowRight, ShieldCheck, Phone, Mail, MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';
import { Button } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { env } from '@/config/env';

const PUBLIC_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Explore Tenders', to: '/tenders' },
  { label: 'Public Awards', to: '/awards' },
  { label: 'Help & FAQ', to: '/public-help' },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user, getDefaultDashboardPath } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Institutional Banner */}
      <div className="bg-navy-950 text-slate-300 text-xs py-2 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-400 shrink-0" />
            <span>Official University e-Procurement & Sealed Electronic Tendering Portal</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-[11px]">
            <span>Server Timezone: {env.defaultTimezone}</span>
            {env.useMockApi && (
              <span className="rounded-full bg-teal-500/20 text-teal-300 px-2 py-0.5 font-medium">
                Dev Sandbox Mode
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'px-3.5 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'text-navy-900 bg-slate-100 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <Link to={getDefaultDashboardPath()}>
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Go to Workspace ({user.firstName})
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="accent" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Vendor Registration
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-200 bg-white overflow-hidden"
            >
              <div className="px-4 py-4 space-y-2">
                {PUBLIC_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'block px-3.5 py-2.5 rounded-lg text-sm font-medium',
                        isActive ? 'bg-navy-50 text-navy-900 font-semibold' : 'text-slate-700 hover:bg-slate-50',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                  {isAuthenticated ? (
                    <Link to={getDefaultDashboardPath()} onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="primary" className="w-full">
                        Open My Workspace
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" className="w-full">
                          Sign In
                        </Button>
                      </Link>
                      <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="accent" className="w-full">
                          Register as Vendor
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Enterprise University Footer */}
      <footer className="bg-navy-950 text-slate-300 border-t border-white/10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-xs text-slate-400 leading-relaxed">
              Dedicated to fair, transparent, competitive, and auditable university procurement across all academic faculties and campus operations.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Public Portal
            </h3>
            <ul className="space-y-2 text-xs">
              <li><Link to="/tenders" className="hover:text-teal-300 transition-colors">Active Tender Notices</Link></li>
              <li><Link to="/awards" className="hover:text-teal-300 transition-colors">Published Award Notices</Link></li>
              <li><Link to="/register" className="hover:text-teal-300 transition-colors">Supplier Registration</Link></li>
              <li><Link to="/public-help" className="hover:text-teal-300 transition-colors">Bidding Guidelines & FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Governance & Compliance
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>Two-Envelope Confidentiality Policy</li>
              <li>Server-Enforced Submission Deadlines</li>
              <li>Conflict-of-Interest Disclosure Standard</li>
              <li>Append-Only Audit Recordkeeping</li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Central Procurement Office
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>Administration Hall, Suite 210, Meridian State University</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                <span>procurement@meridian.edu</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                <span>+1 (555) 201-4400 (Mon–Fri, 08:30–17:00)</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-slate-500">
          © {new Date().getFullYear()} {env.universityName} — University Tender Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
