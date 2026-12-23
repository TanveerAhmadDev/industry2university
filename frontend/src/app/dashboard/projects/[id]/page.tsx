'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, Clock, Coins, Eye, FileText, Hourglass, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { Project } from '@/lib/types';
import { cn, daysUntil, fmtDate, money, timeAgo, timeLeft } from '@/lib/utils';
import { useToast } from '@/components/toast';
import {
  Avatar, Button, Card, ErrorState, Lifecycle, ProgressRing, Skeleton, Skills, StatusBadge,
} from '@/components/ui';
import { InterestPanel } from '@/components/project/interest-panel';
import { AdminPanel } from '@/components/project/admin-panel';
import { ApplicationsPanel } from '@/components/project/applications-panel';
import { TeamPanel } from '@/components/project/team-panel';
import { MilestonesPanel } from '@/components/project/milestones-panel';
import { AcceptPanel } from '@/components/project/accept-panel';
import { BriefAttachments } from '@/components/project/attachments';
import { DiscussionPanel } from '@/components/project/discussion-panel';

function Fact({ icon: I, label, value, sub, warn }: { icon: typeof Coins; label: string; value: string; sub?: string | null; warn?: boolean }) {
  return (
    <div className="flex items-start gap-2.5 py-2.5">
      <I className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="text-[13px] font-medium tabular-nums">{value}</p>
        {sub && <p className={cn('text-xs', warn ? 'font-medium text-warn' : 'text-faint')}>{sub}</p>}
      </div>
    </div>
  );
}

function CancelProject({ project, onDone }: { project: Project; onDone: () => void }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try { await api.patch(`/projects/${project.id}/cancel`); toast.success('Problem cancelled'); onDone(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not cancel'); }
    finally { setBusy(false); }
  }

  if (!confirm) {
    return <button onClick={() => setConfirm(true)} className="w-full text-center text-[13px] text-muted underline-offset-4 hover:text-danger hover:underline">Cancel this problem</button>;
  }
  return (
    <div className="space-y-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm animate-fade-in">
      <p>Cancel this problem for everyone involved? This can’t be undone.</p>
      <div className="flex gap-2">
        <Button size="sm" variant="danger" loading={busy} onClick={run}>Yes, cancel it</Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Keep</Button>
      </div>
    </div>
  );
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useAsync(() => api.get<Project>(`/projects/${id}`), [id]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
      </div>
    );
  }
  if (error || !p || !user) return <ErrorState message={error || 'Project not found'} retry={reload} />;

  const rel = p.relation!;
  const participant = ['owner', 'university', 'assignee'].includes(rel);
  const backHref = rel === 'university' || rel === 'assignee' ? '/dashboard/work' : '/dashboard';
  const backLabel = rel === 'university' || rel === 'assignee' ? 'Projects' : user.role === 'industry' ? 'Your problems' : 'Open problems';
  const delivery = ['assigned', 'in_progress', 'completed'].includes(p.status);
  const org = p.company_name || p.industry_name;
  const interestDays = daysUntil(p.interest_deadline);
  // Milestones and progress are the university team's own tools; the company doesn't see them
  const showProgress = rel !== 'owner' && p.status !== 'open' && p.status !== 'cancelled';

  return (
    <>
      <Link href={backHref} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
      </Link>

      <header className="mb-6 border-b border-line pb-5 animate-fade-up">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex items-center gap-2 text-[13px]">
            <Avatar name={org} size="xs" className="rounded-md" />
            <span className="font-medium">{org}</span>
          </span>
          <span className="text-xs text-faint">Posted {timeAgo(p.created_at)}</span>
          <span className="ml-auto"><StatusBadge status={p.status} /></span>
        </div>
        <h1 className="mt-3 max-w-3xl text-2xl font-semibold leading-tight">{p.title}</h1>
        {p.skills_required.length > 0 && <div className="mt-3"><Skills items={p.skills_required} max={12} /></div>}
        <div className="mt-5 rounded-xl border border-line bg-surface px-4 py-3"><Lifecycle status={p.status} /></div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5">
          <section className="animate-fade-up">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4 text-muted" />The problem</h2>
            <p dir="auto" className="max-w-2xl whitespace-pre-line text-sm leading-6 text-ink/90">{p.description}</p>
          </section>

          <BriefAttachments project={p} />

          {user.role === 'student' && rel === 'viewer' && p.status === 'open' && <InterestPanel project={p} />}
          {user.role === 'uni_admin' && <AdminPanel project={p} onChange={reload} />}
          {user.role === 'industry' && rel === 'owner' && <ApplicationsPanel project={p} onChange={reload} />}

          {participant && p.status !== 'open' && p.status !== 'cancelled' && <TeamPanel project={p} relation={rel} onChange={reload} />}
          {participant && rel !== 'owner' && delivery && <MilestonesPanel project={p} relation={rel} onChange={reload} />}
          {rel === 'owner' && ['assigned', 'in_progress'].includes(p.status) && <AcceptPanel project={p} onChange={reload} />}
          {participant && <DiscussionPanel project={p} />}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-16 lg:self-start">
          {showProgress && (
            <Card className="flex items-center gap-4 p-4 animate-fade-up">
              <ProgressRing pct={p.progress_percent} size={64} stroke={6} />
              <div>
                <p className="text-sm font-semibold">Progress</p>
                <p className="mt-0.5 text-xs text-muted">
                  {p.total_milestones ? `${p.completed_milestones} of ${p.total_milestones} milestones done` : 'No milestones yet'}
                </p>
              </div>
            </Card>
          )}
          <Card className="divide-y divide-line px-4 py-0.5 animate-fade-up">
            <Fact icon={Coins} label="Budget" value={p.budget ? money(p.budget) : 'Not specified'} />
            <Fact icon={CalendarDays} label="Project due" value={fmtDate(p.deadline)} />
            {p.interest_deadline && <Fact icon={Hourglass} label="Student interest closes" value={fmtDate(p.interest_deadline)}
              sub={p.status === 'open' ? timeLeft(p.interest_deadline) : null}
              warn={p.status === 'open' && interestDays !== null && interestDays >= 0 && interestDays <= 3} />}
            {p.application_deadline && <Fact icon={Send} label="University applications close" value={fmtDate(p.application_deadline)} />}
            <Fact icon={Eye} label="Visible to" value={p.visibility === 'invited_only' ? 'Invited universities' : 'All universities'} />
            <Fact icon={Clock} label="Posted" value={fmtDate(p.created_at)} />
          </Card>
          {rel === 'owner' && !['completed', 'cancelled'].includes(p.status) && <CancelProject project={p} onDone={reload} />}
        </aside>
      </div>
    </>
  );
}
