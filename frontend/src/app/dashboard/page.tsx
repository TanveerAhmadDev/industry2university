'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2, Clock, FolderOpen, Heart, LayoutGrid, List, Plus, Rocket, Search, ShieldCheck, UserCheck, X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { ManagedStudent, Project, ProjectStatus } from '@/lib/types';
import { cn, daysUntil, greeting } from '@/lib/utils';
import {
  Button, Callout, EmptyState, ErrorState, Input, Kbd, ListSkeleton, PageHeader, Segmented, StatCard,
} from '@/components/ui';
import { ProjectTable } from '@/components/project-table';

type View = 'list' | 'grid';
const VIEW_KEY = 'tandem_view';

function useView(): [View, (v: View) => void] {
  const [view, setView] = useState<View>('list');
  useEffect(() => {
    try { const v = localStorage.getItem(VIEW_KEY); if (v === 'grid' || v === 'list') setView(v); } catch { /* ignore */ }
  }, []);
  return [view, (v) => { setView(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ } }];
}

/** Search box + optional filter + list/grid switch. Press "/" anywhere to jump to search. */
function Toolbar({ q, setQ, view, setView, filter }: {
  q: string; setQ: (v: string) => void; view: View; setView: (v: View) => void; filter?: React.ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, company or skill" className="pl-9 pr-14" aria-label="Search problems" />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {q ? <button onClick={() => setQ('')} aria-label="Clear search" className="rounded p-1 text-faint hover:text-ink"><X className="h-3.5 w-3.5" /></button> : <span className="hidden md:inline"><Kbd>/</Kbd></span>}
          </span>
        </div>
        {filter}
      </div>
      <div className="hidden rounded-lg bg-ink/[0.05] p-1 md:inline-flex" role="radiogroup" aria-label="Layout">
        {([['list', List], ['grid', LayoutGrid]] as const).map(([k, I]) => (
          <button key={k} role="radio" aria-checked={view === k} onClick={() => setView(k)} title={`${k} view`}
            className={cn('grid h-8 w-9 place-items-center rounded-md transition-all', view === k ? 'bg-surface text-ink shadow-card' : 'text-faint hover:text-ink')}>
            <I className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

function matches(p: Project, q: string) {
  const n = q.trim().toLowerCase();
  return !n || [p.title, p.company_name, p.industry_name, ...p.skills_required].join(' ').toLowerCase().includes(n);
}

const firstName = (n: string) => n.split(' ')[0];

/* ---------------- Industry ---------------- */
type IndustryFilter = 'all' | 'open' | 'delivery' | 'completed';
const DELIVERY: ProjectStatus[] = ['awarded', 'assigned', 'in_progress'];

function IndustryHome() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.get<Project[]>('/projects'), []);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<IndustryFilter>('all');
  const [view, setView] = useView();

  const p = data || [];
  const stats = {
    open: p.filter((x) => x.status === 'open').length,
    active: p.filter((x) => DELIVERY.includes(x.status)).length,
    done: p.filter((x) => x.status === 'completed').length,
  };
  const filtered = p.filter((x) => matches(x, q) && (
    filter === 'all' || (filter === 'open' && x.status === 'open') ||
    (filter === 'delivery' && DELIVERY.includes(x.status)) || (filter === 'completed' && x.status === 'completed')));

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName(user!.name)}`}
        title="Your problems"
        description="Everything you’ve posted, and where each one stands."
        action={<Link href="/dashboard/projects/new"><Button icon={Plus}>Post a problem</Button></Link>}
      />
      {p.length > 0 && (
        <div className="mb-8 grid grid-cols-3 gap-2.5 sm:gap-3">
          <StatCard label="Accepting applications" value={stats.open} icon={FolderOpen} />
          <StatCard label="In delivery" value={stats.active} icon={Rocket} tone="info" />
          <StatCard label="Completed" value={stats.done} icon={CheckCircle2} tone="neutral" />
        </div>
      )}
      {p.length > 0 && (
        <Toolbar q={q} setQ={setQ} view={view} setView={setView} filter={
          <Segmented value={filter} onChange={setFilter} options={[
            { key: 'all', label: 'All', count: p.length },
            { key: 'open', label: 'Open', count: stats.open },
            { key: 'delivery', label: 'In delivery', count: stats.active },
            { key: 'completed', label: 'Completed', count: stats.done },
          ]} />
        } />
      )}
      {loading ? <ListSkeleton /> : error ? <ErrorState message={error} retry={reload} /> : (
        <ProjectTable
          projects={filtered}
          view={view}
          empty={p.length ? (
            <EmptyState icon={Search} title="Nothing matches" action={<Button variant="secondary" onClick={() => { setQ(''); setFilter('all'); }}>Clear filters</Button>}>
              Try another search term or status.
            </EmptyState>
          ) : (
            <EmptyState icon={Rocket} title="You haven’t posted a problem yet"
              action={<Link href="/dashboard/projects/new"><Button icon={Plus}>Post your first problem</Button></Link>}>
              Describe the problem, the skills you need and your deadlines. Universities and their students will see it straight away.
            </EmptyState>
          )}
        />
      )}
    </>
  );
}

/* ---------------- Student & university admin ---------------- */
type FeedFilter = 'all' | 'match' | 'closing' | 'interested';

function FeedHome({ admin }: { admin: boolean }) {
  const { user, refresh } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.get<Project[]>('/projects'), []);
  const students = useAsync(() => (admin ? api.get<ManagedStudent[]>('/students') : Promise.resolve([] as ManagedStudent[])), [admin]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [view, setView] = useView();

  useEffect(() => { refresh(); /* pick up verification changes */ }, [refresh]);

  const p = data || [];
  const mySkills = (user?.skills || []).map((s) => s.toLowerCase());
  const closingSoon = (x: Project) => { const d = daysUntil(x.interest_deadline); return d !== null && d >= 0 && d <= 7; };
  const skillMatch = (x: Project) => x.skills_required.some((s) => mySkills.includes(s.toLowerCase()));

  const filtered = useMemo(() => p.filter((x) => matches(x, q) && (
    filter === 'all' || (filter === 'closing' && closingSoon(x)) ||
    (filter === 'interested' && x.interest_shown) || (filter === 'match' && skillMatch(x)))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [p, q, filter, mySkills.join()]);

  const unverified = (students.data || []).filter((s) => !s.is_verified).length;
  const verified = (students.data || []).length - unverified;
  const interested = p.filter((x) => x.interest_shown).length;

  const filterOptions: { key: FeedFilter; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: p.length },
    ...(!admin && mySkills.length ? [{ key: 'match' as const, label: 'Matches my skills', count: p.filter(skillMatch).length }] : []),
    { key: 'closing', label: 'Closing this week', count: p.filter(closingSoon).length },
    ...(!admin ? [{ key: 'interested' as const, label: 'Interest sent', count: interested }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName(user!.name)}`}
        title={admin ? 'Opportunities' : 'Open problems'}
        description={admin
          ? 'Problems from companies that your students can work on. Review interest, shortlist, and apply for your university.'
          : 'Real problems posted by companies. Send a note of interest and your university admin takes it from there.'}
      />

      <div className="mb-6 grid grid-cols-3 gap-2.5 sm:gap-3">
        <StatCard label="Open problems" value={p.length} icon={FolderOpen} />
        {admin ? (
          <>
            <StatCard label="Verified students" value={verified} icon={ShieldCheck} tone="info" />
            <StatCard label="Awaiting verification" value={unverified} icon={UserCheck} tone={unverified ? 'warn' : 'neutral'} />
          </>
        ) : (
          <>
            <StatCard label="Interest sent" value={interested} icon={Heart} tone="info" />
            <StatCard label="Closing this week" value={p.filter(closingSoon).length} icon={Clock} tone="warn" />
          </>
        )}
      </div>

      {!admin && user && !user.isVerified && (
        <div className="mb-6">
          <Callout tone="warn" title="Waiting for your university to verify you">
            You can browse problems now. Showing interest unlocks once your university admin verifies your account.
          </Callout>
        </div>
      )}
      {admin && unverified > 0 && (
        <div className="mb-6">
          <Callout tone="accent" title={`${unverified} student${unverified > 1 ? 's' : ''} waiting for verification`}>
            Students can’t show interest until you verify them. <Link href="/dashboard/students" className="font-medium text-ink underline underline-offset-4">Review students</Link>
          </Callout>
        </div>
      )}

      <Toolbar q={q} setQ={setQ} view={view} setView={setView}
        filter={<Segmented value={filter} onChange={setFilter} options={filterOptions} />} />

      {loading ? <ListSkeleton /> : error ? <ErrorState message={error} retry={reload} /> : (
        <ProjectTable
          projects={filtered}
          dateMode="apply"
          view={view}
          empty={
            <EmptyState icon={Search} title={q || filter !== 'all' ? 'Nothing matches' : 'No open problems right now'}
              action={q || filter !== 'all' ? <Button variant="secondary" onClick={() => { setQ(''); setFilter('all'); }}>Clear filters</Button> : undefined}>
              {q || filter !== 'all' ? 'Try a different skill, company name or filter.' : 'New problems appear here as soon as a company posts them.'}
            </EmptyState>
          }
        />
      )}
    </>
  );
}

export default function DashboardHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === 'industry') return <IndustryHome />;
  return <FeedHome admin={user.role === 'uni_admin'} />;
}
