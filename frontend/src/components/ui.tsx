import {
  ButtonHTMLAttributes, ComponentType, InputHTMLAttributes, ReactNode, SelectHTMLAttributes,
  TextareaHTMLAttributes, forwardRef,
} from 'react';
import { AlertTriangle, Check, CircleAlert, Info, Inbox, Sparkles } from 'lucide-react';
import { avatarTone, cn, initials, LIFECYCLE, STATUS } from '@/lib/utils';
import type { ProjectStatus } from '@/lib/types';

type Icon = ComponentType<{ className?: string }>;

/* ---------- Buttons ---------- */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: Icon;
};

export function Button({ variant = 'primary', size = 'md', loading, icon: I, className, children, disabled, ...rest }: ButtonProps) {
  const variants = {
    primary: 'bg-accent text-accent-fg shadow-card hover:bg-accent-dark active:translate-y-px',
    secondary: 'border border-line bg-surface text-ink shadow-card hover:border-faint/60 hover:bg-subtle',
    soft: 'bg-accent-soft text-accent-dark hover:bg-accent/15',
    ghost: 'text-muted hover:bg-ink/5 hover:text-ink',
    danger: 'border border-danger/30 bg-surface text-danger hover:bg-danger/5',
  };
  const sizes = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-[15px] gap-2' };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-all duration-150',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant], sizes[size], className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="h-3.5 w-3.5" /> : I ? <I className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: I, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: Icon }) {
  return (
    <button aria-label={label} title={label}
      className={cn('inline-grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink', className)} {...rest}>
      <I className="h-[18px] w-[18px]" />
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Form controls ---------- */
const control =
  'w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-faint shadow-card ' +
  'transition-[border-color,box-shadow] hover:border-faint/70 focus:border-accent focus:outline-none focus:shadow-glow ' +
  'disabled:bg-subtle disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => <input ref={ref} className={cn(control, 'h-10', className)} {...p} />,
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...p }, ref) => <textarea ref={ref} className={cn(control, 'min-h-[96px] py-2.5 leading-relaxed', className)} {...p} />,
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...p }, ref) => <select ref={ref} className={cn(control, 'h-10', className)} {...p} />,
);
Select.displayName = 'Select';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/* ---------- Avatars ---------- */
export function Avatar({ name, size = 'md', className }: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg'; className?: string }) {
  const sizes = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-9 w-9 text-[13px]', lg: 'h-12 w-12 text-base' };
  return (
    <span aria-hidden className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold', sizes[size], avatarTone(name), className)}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  return (
    <span className="flex -space-x-2">
      {names.slice(0, max).map((n, i) => <Avatar key={i} name={n} size="xs" className="ring-2 ring-surface" />)}
      {names.length > max && <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-ink/10 text-[10px] font-semibold ring-2 ring-surface">+{names.length - max}</span>}
    </span>
  );
}

/* ---------- Status ---------- */
export function StatusBadge({ status, size = 'md' }: { status: ProjectStatus; size?: 'sm' | 'md' }) {
  const s = STATUS[status];
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-[13px]', s.pill,
    )}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot, status === 'in_progress' && 'animate-pulse')} />
      {s.label}
    </span>
  );
}

const CHIP_TONES = {
  neutral: 'bg-ink/5 text-muted ring-ink/10',
  accent: 'bg-accent-soft text-accent-dark ring-accent/20',
  info: 'bg-info/10 text-info ring-info/20',
  warn: 'bg-warn/10 text-warn ring-warn/25',
  danger: 'bg-danger/10 text-danger ring-danger/20',
};
export function Chip({ tone = 'neutral', children }: { tone?: keyof typeof CHIP_TONES; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset', CHIP_TONES[tone])}>
      {children}
    </span>
  );
}

export const INTEREST_CHIP = {
  pending: { tone: 'neutral', label: 'Pending' },
  shortlisted: { tone: 'accent', label: 'Shortlisted' },
  rejected: { tone: 'danger', label: 'Not selected' },
} as const;

export const APPLICATION_CHIP = {
  applied: { tone: 'info', label: 'Under review' },
  changes_requested: { tone: 'warn', label: 'Changes requested' },
  awarded: { tone: 'accent', label: 'Awarded' },
  rejected: { tone: 'danger', label: 'Not selected' },
} as const;

export function Skills({ items, max = 4 }: { items: string[]; max?: number }) {
  if (!items?.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {items.slice(0, max).map((s) => (
        <span key={s} className="rounded-md bg-ink/[0.045] px-1.5 py-px text-xs text-muted">{s}</span>
      ))}
      {items.length > max && <span className="px-1 text-xs text-faint">+{items.length - max}</span>}
    </span>
  );
}

/* ---------- Progress ---------- */
export function ProgressTrack({
  total, done, showLabel = true, className,
}: { total: number; done: number; showLabel?: boolean; className?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={cn('w-full', className)}>
      {total === 0 ? (
        <div className="h-1.5 rounded-full border border-dashed border-line" />
      ) : (
        <div className="flex gap-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', i < done ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>
      )}
      {showLabel && (
        <p className="mt-1.5 text-xs tabular-nums text-muted">
          {total === 0 ? 'No milestones yet' : `${done} of ${total} milestones · ${pct}%`}
        </p>
      )}
    </div>
  );
}

export function ProgressRing({ pct, size = 96, stroke = 8, label }: { pct: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className="stroke-accent transition-[stroke-dashoffset] duration-700"
          strokeDasharray={circ} strokeDashoffset={circ - (circ * pct) / 100} />
      </svg>
      <div className="absolute text-center">
        <p className="text-xl font-semibold tabular-nums leading-none">{pct}%</p>
        {label && <p className="mt-1 text-[11px] text-muted">{label}</p>}
      </div>
    </div>
  );
}

/** Horizontal stepper that shows where a project sits in its lifecycle. */
export function Lifecycle({ status }: { status: ProjectStatus }) {
  const current = STATUS[status].step;
  if (current < 0) {
    return <Callout tone="neutral" title="This problem was cancelled">It no longer accepts interest or applications.</Callout>;
  }
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Project lifecycle">
      {LIFECYCLE.map((s, i) => {
        const done = i < current || status === 'completed';
        const active = i === current && status !== 'completed';
        return (
          <li key={s.status} className="min-w-0" aria-current={active ? 'step' : undefined}>
            <div className={cn('h-1 rounded-full', done ? 'bg-accent' : active ? 'bg-accent/50' : 'bg-line')} />
            <div className="mt-2 flex items-center gap-1.5">
              <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px] font-bold',
                done ? 'bg-accent text-accent-fg' : active ? 'bg-accent-soft text-accent-dark ring-1 ring-accent/40' : 'bg-ink/5 text-faint')}>
                {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn('truncate text-xs font-medium', done || active ? 'text-ink' : 'text-faint')}>{s.label}</span>
            </div>
            <p className="mt-0.5 hidden truncate text-[11px] text-muted xl:block">{s.hint}</p>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Layout bits ---------- */
export function PageHeader({ title, description, action, eyebrow }: { title: string; description?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div>
        {eyebrow && <p className="mb-1.5 text-[13px] font-medium text-accent">{eyebrow}</p>}
        <h1 className="text-[1.7rem] font-semibold leading-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-xl border border-line bg-surface shadow-card', className)}>{children}</div>;
}

export function Panel({
  title, description, action, children, className, icon: I,
}: { title?: string; description?: string; action?: ReactNode; children: ReactNode; className?: string; icon?: Icon }) {
  return (
    <section className={cn('rounded-xl border border-line bg-surface shadow-card animate-fade-up', className)}>
      {title && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {I && <span className="mt-px grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-dark"><I className="h-4 w-4" /></span>}
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, icon: I, tone = 'accent', hint }: {
  label: string; value: number | string; icon: Icon; tone?: 'accent' | 'info' | 'warn' | 'neutral'; hint?: string;
}) {
  const tones = {
    accent: 'bg-accent-soft text-accent-dark',
    info: 'bg-info/10 text-info',
    warn: 'bg-warn/10 text-warn',
    neutral: 'bg-ink/5 text-ink',
  };
  return (
    <Card className="flex flex-col items-start gap-2.5 p-3.5 animate-fade-up sm:flex-row sm:items-center sm:gap-4 sm:p-4">
      <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl', tones[tone])}><I className="h-4 w-4 sm:h-5 sm:w-5" /></span>
      <div className="min-w-0 max-w-full">
        <p className="text-xl font-semibold tabular-nums leading-none sm:text-2xl">{value}</p>
        <p className="mt-1 text-xs leading-snug text-muted sm:truncate sm:text-[13px]">{label}</p>
        {hint && <p className="truncate text-xs text-faint">{hint}</p>}
      </div>
    </Card>
  );
}

/** Pill-style segmented control, used for filters and tabs */
export function Segmented<K extends string>({ options, value, onChange, className }: {
  options: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; className?: string;
}) {
  return (
    <div role="tablist" className={cn('scrollbar-none inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-ink/[0.05] p-1', className)}>
      {options.map((o) => (
        <button key={o.key} role="tab" aria-selected={value === o.key} onClick={() => onChange(o.key)}
          className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-all',
            value === o.key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink')}>
          {o.label}
          {o.count !== undefined && (
            <span className={cn('rounded px-1 text-[11px] tabular-nums', value === o.key ? 'bg-accent-soft text-accent-dark' : 'bg-ink/5')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Callout({ tone = 'neutral', title, children }: { tone?: 'neutral' | 'warn' | 'danger' | 'accent'; title?: string; children: ReactNode }) {
  const tones = {
    neutral: ['border-line bg-subtle', 'text-muted', Info],
    warn: ['border-warn/30 bg-warn/[0.06]', 'text-warn', AlertTriangle],
    danger: ['border-danger/30 bg-danger/[0.06]', 'text-danger', CircleAlert],
    accent: ['border-accent/25 bg-accent-soft/70', 'text-accent', Sparkles],
  } as const;
  const [box, iconColor, I] = tones[tone];
  return (
    <div className={cn('flex gap-3 rounded-xl border px-4 py-3 text-sm', box)}>
      <I className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} />
      <div className="min-w-0">
        {title && <p className="mb-0.5 font-medium">{title}</p>}
        <div className="text-muted">{children}</div>
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-ink/[0.07]', className)} />;
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Card className="overflow-hidden">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-5 border-b border-line px-5 py-4 last:border-0">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-1/4" /></div>
          <Skeleton className="hidden h-6 w-24 rounded-full md:block" />
          <Skeleton className="hidden h-2 w-32 md:block" />
        </div>
      ))}
    </Card>
  );
}

export function EmptyState({ title, children, action, icon: I = Inbox }: { title: string; children?: ReactNode; action?: ReactNode; icon?: Icon }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface/50 px-6 py-14 text-center animate-fade-up">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent-dark"><I className="h-6 w-6" /></span>
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="flex gap-3 rounded-xl border border-danger/25 bg-danger/5 px-5 py-4 text-sm">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
      <div>
        <p className="font-medium text-danger">Couldn’t load this</p>
        <p className="mt-0.5 text-muted">{message}</p>
        {retry && <Button variant="secondary" size="sm" className="mt-3" onClick={retry}>Try again</Button>}
      </div>
    </div>
  );
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <Spinner className="h-5 w-5 text-muted" />
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-subtle px-1.5 font-mono text-[11px] text-muted">{children}</kbd>;
}
