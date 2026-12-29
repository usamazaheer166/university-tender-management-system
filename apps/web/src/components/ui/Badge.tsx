import React from 'react';
import { cn, humanizeEnum } from '@/lib/utils';

export type BadgeTone =
  | 'slate'
  | 'navy'
  | 'teal'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'blue'
  | 'violet';

const toneClasses: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  navy: 'bg-navy-50 text-navy-800 border-navy-200/80',
  teal: 'bg-teal-50 text-teal-800 border-teal-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
  violet: 'bg-violet-50 text-violet-800 border-violet-200',
};

const dotClasses: Record<BadgeTone, string> = {
  slate: 'bg-slate-500',
  navy: 'bg-navy-700',
  teal: 'bg-teal-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
  blue: 'bg-sky-600',
  violet: 'bg-violet-600',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ tone = 'slate', dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotClasses[tone])} />}
      {children}
    </span>
  );
}

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  // Positive / Open / Active
  OPEN: 'emerald',
  PUBLISHED: 'teal',
  APPROVED: 'emerald',
  ACCEPTED: 'emerald',
  AWARDED: 'emerald',
  AWARD_PUBLISHED: 'emerald',
  CONTRACT_ACTIVE: 'teal',
  ACTIVE: 'emerald',
  COMPLETED: 'navy',
  TECHNICALLY_QUALIFIED: 'emerald',
  CLEAN: 'emerald',
  // Pending / Review / In progress
  DRAFT: 'slate',
  SCHEDULED: 'blue',
  SUBMITTED: 'blue',
  RESUBMITTED: 'blue',
  RECEIVED_LOCKED: 'navy',
  OPENED: 'blue',
  OPENING: 'blue',
  UNDER_REVIEW: 'amber',
  UNDER_EVALUATION: 'violet',
  UNDER_TECHNICAL_EVALUATION: 'violet',
  FINANCIAL_EVALUATION: 'violet',
  PENDING_APPROVAL: 'amber',
  PENDING_AWARD_APPROVAL: 'amber',
  PENDING_VERIFICATION: 'amber',
  PENDING_EMAIL_VERIFICATION: 'amber',
  RECOMMENDATION_PREPARED: 'blue',
  SUBMITTED_FOR_APPROVAL: 'amber',
  CONVERTED_TO_TENDER: 'teal',
  IN_PROGRESS: 'blue',
  PENDING: 'amber',
  // Attention / Returned
  CHANGES_REQUESTED: 'amber',
  INFO_REQUESTED: 'amber',
  RETURNED_FOR_REVISION: 'amber',
  REVISION_REQUESTED: 'amber',
  VARIATION_PENDING: 'amber',
  CLOSED: 'slate',
  // Negative / Terminal
  REJECTED: 'rose',
  CANCELLED: 'rose',
  SUSPENDED: 'rose',
  DISPUTED: 'rose',
  TERMINATED: 'rose',
  WITHDRAWN: 'slate',
  UNSUCCESSFUL: 'slate',
  TECHNICALLY_DISQUALIFIED: 'rose',
  INACTIVE: 'slate',
  // Audit severities
  INFO: 'blue',
  WARNING: 'amber',
  CRITICAL: 'rose',
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tone = STATUS_TONE_MAP[status] ?? 'slate';
  return (
    <Badge tone={tone} dot className={className}>
      {humanizeEnum(status)}
    </Badge>
  );
}
