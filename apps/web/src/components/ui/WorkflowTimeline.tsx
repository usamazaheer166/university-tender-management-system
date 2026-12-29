import { Check, Clock, AlertCircle } from 'lucide-react';
import type { TimelineEvent } from '@utms/shared-types';
import { cn, formatDate, humanizeEnum } from '@/lib/utils';

export function WorkflowStepper({
  steps,
  currentStatus,
  terminalStates = ['CANCELLED', 'SUSPENDED', 'REJECTED', 'WITHDRAWN', 'TERMINATED'],
}: {
  steps: string[];
  currentStatus: string;
  terminalStates?: string[];
}) {
  const isTerminal = terminalStates.includes(currentStatus);
  const currentIdx = steps.indexOf(currentStatus);

  return (
    <div className="w-full overflow-x-auto pb-2">
      <ol className="flex items-center min-w-max gap-1">
        {steps.map((step, index) => {
          const isCompleted = !isTerminal && currentIdx > index;
          const isCurrent = !isTerminal && currentIdx === index;
          return (
            <li key={step} className="flex items-center">
              <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg">
                <span
                  className={cn(
                    'h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-semibold border shrink-0',
                    isCompleted && 'bg-teal-600 border-teal-600 text-white',
                    isCurrent && 'bg-navy-900 border-navy-900 text-white ring-4 ring-navy-900/10',
                    !isCompleted && !isCurrent && 'bg-white border-slate-300 text-slate-500',
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span
                  className={cn(
                    'text-xs whitespace-nowrap',
                    isCurrent && 'font-semibold text-navy-900',
                    isCompleted && 'font-medium text-teal-800',
                    !isCompleted && !isCurrent && 'text-slate-500',
                  )}
                >
                  {humanizeEnum(step)}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'h-0.5 w-6 rounded-full',
                    isCompleted ? 'bg-teal-500' : 'bg-slate-200',
                  )}
                />
              )}
            </li>
          );
        })}
        {isTerminal && (
          <li className="flex items-center ml-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-3.5 w-3.5" />
              {humanizeEnum(currentStatus)}
            </span>
          </li>
        )}
      </ol>
    </div>
  );
}

export function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="text-xs text-slate-500 py-4">No timeline activity recorded yet.</p>;
  }

  return (
    <ol className="relative border-l border-slate-200 ml-2.5 space-y-5 py-1">
      {events.map((event, idx) => (
        <li key={event.id} className="ml-5">
          <span
            className={cn(
              'absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white',
              idx === 0 ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600',
            )}
          >
            <Clock className="h-3 w-3" />
          </span>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <p className="text-sm font-semibold text-slate-900">{event.title}</p>
            <time className="text-[11px] font-mono text-slate-500">
              {formatDate(event.timestamp, true)}
            </time>
          </div>
          {event.description && (
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{event.description}</p>
          )}
          {event.reason && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-md px-2.5 py-1.5 mt-1.5">
              <strong>Reason:</strong> {event.reason}
            </p>
          )}
          <p className="text-[11px] text-slate-500 mt-1">
            By <span className="font-medium text-slate-700">{event.actorName}</span>
            {event.actorRole ? ` · ${humanizeEnum(event.actorRole)}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}
