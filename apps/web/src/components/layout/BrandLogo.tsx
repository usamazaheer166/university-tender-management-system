import React from 'react';
import { cn } from '@/lib/utils';
import { env } from '@/config/env';

export function BrandLogo({
  dark = false,
  compact = false,
  className,
}: {
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs border',
          dark
            ? 'bg-teal-500/15 border-teal-400/30 text-teal-300'
            : 'bg-navy-900 border-navy-800 text-teal-400',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3L2 8l10 5 10-5-10-5z" strokeLinejoin="round" />
          <path d="M6 10.5V16c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 8v6" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className={cn('text-sm font-bold tracking-tight truncate', dark ? 'text-white' : 'text-navy-900')}>
            {env.universityName}
          </p>
          <p className={cn('text-[10px] font-medium uppercase tracking-wider truncate', dark ? 'text-slate-400' : 'text-slate-500')}>
            e-Procurement Portal
          </p>
        </div>
      )}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  badge,
  breadcrumbs,
  actions,
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  breadcrumbs?: { label: string; to?: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 mb-6">
      <div className="min-w-0 space-y-1">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.label}>
                {idx > 0 && <span>/</span>}
                <span className={idx === breadcrumbs.length - 1 ? 'text-slate-700 font-medium' : ''}>
                  {crumb.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-sm text-slate-600 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
