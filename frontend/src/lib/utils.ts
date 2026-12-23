import type { ProjectStatus } from './types';

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function fmtDate(v?: string | null) {
  if (!v) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(v));
}

export function fmtDateTime(v?: string | null) {
  if (!v) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(v));
}

/** "just now", "5 min ago", "3 h ago", "2 d ago", then a date */
export function timeAgo(v?: string | null) {
  if (!v) return '—';
  const s = (Date.now() - new Date(v).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(v);
}

export function timeLeft(v?: string | null) {
  if (!v) return null;
  const d = Math.ceil((new Date(v).getTime() - Date.now()) / 86_400_000);
  if (d < 0) return 'Closed';
  if (d === 0) return 'Closes today';
  if (d === 1) return '1 day left';
  return `${d} days left`;
}

/** Days until a date (negative when past), or null */
export function daysUntil(v?: string | null) {
  if (!v) return null;
  return Math.ceil((new Date(v).getTime() - Date.now()) / 86_400_000);
}

export const isPast = (v?: string | null) => !!v && new Date(v).getTime() < Date.now();

export const money = (v?: string | number | null) =>
  v === null || v === undefined || v === ''
    ? '—'
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(v));

export const fileSize = (b: number) =>
  b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

export function initials(name?: string | null) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Stable pastel tone for an avatar, picked from the name */
const AVATAR_TONES = [
  'bg-accent/15 text-accent',
  'bg-info/15 text-info',
  'bg-warn/15 text-warn',
  'bg-danger/10 text-danger',
  'bg-success/15 text-success',
];
export function avatarTone(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export const STATUS: Record<ProjectStatus, { label: string; dot: string; pill: string; step: number }> = {
  open: { label: 'Open', dot: 'bg-accent', pill: 'bg-accent/10 text-accent ring-accent/20', step: 0 },
  awarded: { label: 'Awarded', dot: 'bg-warn', pill: 'bg-warn/10 text-warn ring-warn/25', step: 1 },
  assigned: { label: 'Team assigned', dot: 'bg-info', pill: 'bg-info/10 text-info ring-info/20', step: 2 },
  in_progress: { label: 'In progress', dot: 'bg-info', pill: 'bg-info/10 text-info ring-info/20', step: 3 },
  completed: { label: 'Completed', dot: 'bg-success', pill: 'bg-success/10 text-success ring-success/20', step: 4 },
  cancelled: { label: 'Cancelled', dot: 'bg-faint', pill: 'bg-ink/5 text-muted ring-ink/10', step: -1 },
};

export const LIFECYCLE: { status: ProjectStatus; label: string; hint: string }[] = [
  { status: 'open', label: 'Open', hint: 'Students show interest, universities apply' },
  { status: 'awarded', label: 'Awarded', hint: 'Company picks one university' },
  { status: 'assigned', label: 'Team', hint: 'University assigns its students' },
  { status: 'in_progress', label: 'Delivery', hint: 'Team works on the solution' },
  { status: 'completed', label: 'Accepted', hint: 'Company accepts the final work' },
];

export const ROLE_LABEL = {
  industry: 'Industry',
  uni_admin: 'University admin',
  student: 'Student',
} as const;
