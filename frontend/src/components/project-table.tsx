import Link from 'next/link';
import { ReactNode } from 'react';
import { CalendarClock, ChevronRight, Coins } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Avatar, Card, Chip, ProgressTrack, Skills, StatusBadge } from './ui';
import { cn, daysUntil, fmtDate, money, timeLeft } from '@/lib/utils';

function Deadline({ p, dateMode }: { p: Project; dateMode: 'due' | 'apply' }) {
  const date = dateMode === 'apply' ? p.interest_deadline : p.deadline;
  const d = daysUntil(date);
  const urgent = dateMode === 'apply' && p.status === 'open' && d !== null && d >= 0 && d <= 3;
  return (
    <div className="text-[13px] tabular-nums">
      <span className={cn(urgent ? 'font-medium text-warn' : 'text-muted')}>{fmtDate(date)}</span>
      {dateMode === 'apply' && p.status === 'open' && timeLeft(date) && (
        <span className={cn('block text-xs', urgent ? 'text-warn' : 'text-faint')}>{timeLeft(date)}</span>
      )}
    </div>
  );
}

function Row({ p, dateMode }: { p: Project; dateMode: 'due' | 'apply' }) {
  const hasProgress = p.status !== 'open' && p.status !== 'cancelled';
  const org = p.company_name || p.industry_name;

  return (
    <Link
      href={`/dashboard/projects/${p.id}`}
      className="group grid items-center gap-x-6 gap-y-3 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-subtle md:grid-cols-[1fr_130px_150px_110px_16px]"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <Avatar name={org} className="rounded-xl" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-medium group-hover:text-accent-dark">{p.title}</p>
            {p.interest_shown && <Chip tone="accent">Interest sent</Chip>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[13px] text-muted">{org}</span>
            <Skills items={p.skills_required} max={3} />
          </div>
        </div>
      </div>
      <div><StatusBadge status={p.status} size="sm" /></div>
      <div>
        {hasProgress
          ? <ProgressTrack total={p.total_milestones} done={p.completed_milestones} showLabel={false} />
          : <span className="text-sm text-faint">—</span>}
      </div>
      <Deadline p={p} dateMode={dateMode} />
      <ChevronRight className="hidden h-4 w-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink md:block" />
    </Link>
  );
}

function GridCard({ p, dateMode }: { p: Project; dateMode: 'due' | 'apply' }) {
  const org = p.company_name || p.industry_name;
  const hasProgress = p.status !== 'open' && p.status !== 'cancelled';
  const date = dateMode === 'apply' ? p.interest_deadline : p.deadline;
  return (
    <Link href={`/dashboard/projects/${p.id}`}
      className="group flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={org} size="sm" className="rounded-lg" />
          <span className="truncate text-[13px] text-muted">{org}</span>
        </div>
        <StatusBadge status={p.status} size="sm" />
      </div>
      <h3 className="mt-4 line-clamp-2 font-semibold leading-snug group-hover:text-accent-dark">{p.title}</h3>
      <p className="mt-1.5 line-clamp-2 text-[13px] text-muted">{p.description}</p>
      <div className="mt-3"><Skills items={p.skills_required} max={3} /></div>
      <div className="mt-auto pt-5">
        {hasProgress && <ProgressTrack total={p.total_milestones} done={p.completed_milestones} className="mb-4" />}
        <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />
            {dateMode === 'apply' && p.status === 'open' ? timeLeft(date) || fmtDate(date) : `Due ${fmtDate(date)}`}
          </span>
          {p.budget && <span className="inline-flex items-center gap-1.5 font-medium text-ink"><Coins className="h-3.5 w-3.5 text-faint" />{money(p.budget)}</span>}
          {p.interest_shown && <Chip tone="accent">Interest sent</Chip>}
        </div>
      </div>
    </Link>
  );
}

export function ProjectTable({
  projects, dateMode = 'due', empty, view = 'list',
}: { projects: Project[]; dateMode?: 'due' | 'apply'; empty: ReactNode; view?: 'list' | 'grid' }) {
  if (!projects.length) return <>{empty}</>;
  if (view === 'grid') {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {projects.map((p, i) => <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}><GridCard p={p} dateMode={dateMode} /></div>)}
      </div>
    );
  }
  return (
    <>
    {/* Phones get cards; the table needs width to be readable */}
    <div className="grid gap-3 md:hidden">
      {projects.map((p) => <GridCard key={p.id} p={p} dateMode={dateMode} />)}
    </div>
    <Card className="hidden overflow-hidden animate-fade-up md:block">
      <div className="hidden grid-cols-[1fr_130px_150px_110px_16px] gap-6 border-b border-line bg-subtle px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-faint md:grid">
        <span>Problem</span><span>Status</span><span>Progress</span>
        <span>{dateMode === 'apply' ? 'Interest closes' : 'Due'}</span><span />
      </div>
      {projects.map((p) => <Row key={p.id} p={p} dateMode={dateMode} />)}
    </Card>
    </>
  );
}
