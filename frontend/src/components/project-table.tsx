import Link from 'next/link';
import { ReactNode } from 'react';
import { CalendarClock, ChevronRight, Coins } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Avatar, Card, Chip, ProgressTrack, Skills, StatusBadge } from './ui';
import { cn, fmtDate, money } from '@/lib/utils';

const columns = (progress?: boolean) =>
  progress ? 'md:grid-cols-[1fr_120px_130px_110px_16px]' : 'md:grid-cols-[1fr_120px_110px_16px]';

function Row({ p, progress }: { p: Project; progress?: boolean }) {
  const hasProgress = progress && p.status !== 'open' && p.status !== 'cancelled';
  const org = p.company_name || p.industry_name;

  return (
    <Link
      href={`/dashboard/projects/${p.id}`}
      className={cn('group grid items-center gap-x-5 gap-y-2 border-b border-line px-4 py-2.5 transition-colors last:border-0 hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none', columns(progress))}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={org} size="sm" className="rounded-lg" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-[13px] font-medium group-hover:text-accent">{p.title}</p>
            {p.interest_shown && <Chip tone="accent">Interest sent</Chip>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-xs text-muted">{org}</span>
            <Skills items={p.skills_required} max={3} />
          </div>
        </div>
      </div>
      <div><StatusBadge status={p.status} size="sm" /></div>
      {progress && <div>
        {hasProgress
          ? <ProgressTrack total={p.total_milestones} done={p.completed_milestones} showLabel={false} />
          : <span className="text-xs text-faint">—</span>}
      </div>}
      <span className="text-xs tabular-nums text-muted">{fmtDate(p.deadline)}</span>
      <ChevronRight className="hidden h-4 w-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink md:block" />
    </Link>
  );
}

function GridCard({ p, progress }: { p: Project; progress?: boolean }) {
  const org = p.company_name || p.industry_name;
  const hasProgress = progress && p.status !== 'open' && p.status !== 'cancelled';
  return (
    <Link href={`/dashboard/projects/${p.id}`}
      className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-faint/70 hover:bg-subtle/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={org} size="sm" className="rounded-lg" />
          <span className="truncate text-xs text-muted">{org}</span>
        </div>
        <StatusBadge status={p.status} size="sm" />
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug group-hover:text-accent">{p.title}</h3>
      <p dir="auto" className="mt-1 line-clamp-2 text-[13px] text-muted">{p.description}</p>
      <div className="mt-3"><Skills items={p.skills_required} max={3} /></div>
      <div className="mt-auto pt-4">
        {hasProgress && <ProgressTrack total={p.total_milestones} done={p.completed_milestones} className="mb-4" />}
        <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />
            {p.deadline ? `Due ${fmtDate(p.deadline)}` : 'No due date'}
          </span>
          {p.budget && <span className="inline-flex items-center gap-1.5 font-medium text-ink"><Coins className="h-3.5 w-3.5 text-faint" />{money(p.budget)}</span>}
          {p.interest_shown && <Chip tone="accent">Interest sent</Chip>}
        </div>
      </div>
    </Link>
  );
}

export function ProjectTable({
  projects, progress, empty, view = 'list',
}: { projects: Project[]; progress?: boolean; empty: ReactNode; view?: 'list' | 'grid' }) {
  if (!projects.length) return <>{empty}</>;
  if (view === 'grid') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {projects.map((p, i) => <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}><GridCard p={p} progress={progress} /></div>)}
      </div>
    );
  }
  return (
    <>
    {/* Phones get cards; the table needs width to be readable */}
    <div className="grid gap-3 md:hidden">
      {projects.map((p) => <GridCard key={p.id} p={p} progress={progress} />)}
    </div>
    <Card className="hidden overflow-hidden animate-fade-up md:block">
      <div className={cn('hidden gap-5 border-b border-line bg-subtle px-4 py-2 text-xs font-medium text-muted md:grid', columns(progress))}>
        <span>Problem</span><span>Status</span>{progress && <span>Progress</span>}
        <span>Due</span><span />
      </div>
      {projects.map((p) => <Row key={p.id} p={p} progress={progress} />)}
    </Card>
    </>
  );
}
