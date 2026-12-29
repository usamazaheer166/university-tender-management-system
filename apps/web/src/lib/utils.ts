import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: string | number | undefined | null,
  currency = 'USD',
): string {
  if (amount === undefined || amount === null || amount === '') return '—';
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (Number.isNaN(numeric)) return String(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatDate(iso?: string | null, includeTime = false): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getDaysRemaining(deadlineIso?: string): number {
  if (!deadlineIso) return 0;
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDeadlineCountdown(deadlineIso?: string): {
  label: string;
  isUrgent: boolean;
  isExpired: boolean;
} {
  if (!deadlineIso) return { label: 'No deadline', isUrgent: false, isExpired: false };
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) {
    return { label: 'Closed', isUrgent: false, isExpired: true };
  }
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days === 0) {
    return { label: `${hours}h remaining`, isUrgent: true, isExpired: false };
  }
  if (days <= 5) {
    return { label: `${days}d ${hours}h left`, isUrgent: true, isExpired: false };
  }
  return { label: `${days} days left`, isUrgent: false, isExpired: false };
}

export function isRecentlyPublished(publicationIso?: string, withinDays = 7): boolean {
  if (!publicationIso) return false;
  const diffMs = Date.now() - new Date(publicationIso).getTime();
  return diffMs >= 0 && diffMs <= withinDays * 24 * 60 * 60 * 1000;
}

export function humanizeEnum(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
