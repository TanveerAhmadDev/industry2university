'use client';
import { FormEvent, useState } from 'react';
import { Check, Flag, Plus, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { Milestone, MilestoneStatus, Progress, Project, Relation } from '@/lib/types';
import { cn, fmtDate, isPast } from '@/lib/utils';
import { useToast } from '../toast';
import { Button, Callout, Chip, ErrorState, Input, Panel, ProgressTrack, Skeleton } from '../ui';

const OPTIONS: { v: MilestoneStatus; label: string }[] = [
  { v: 'pending', label: 'To do' },
  { v: 'in_progress', label: 'Doing' },
  { v: 'completed', label: 'Done' },
];

function StatusSwitch({ value, onChange, disabled }: { value: MilestoneStatus; onChange: (v: MilestoneStatus) => void; disabled?: boolean }) {
  return (
    <div className="inline-flex rounded-lg bg-ink/[0.05] p-0.5" role="group">
      {OPTIONS.map((o) => (
        <button key={o.v} type="button" disabled={disabled} onClick={() => value !== o.v && onChange(o.v)} aria-pressed={value === o.v}
          className={cn('rounded-md px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-60',
            value === o.v ? (o.v === 'completed' ? 'bg-success text-white dark:text-black' : o.v === 'in_progress' ? 'bg-info text-white dark:text-black' : 'bg-surface text-ink shadow-[0_0_0_1px_rgb(var(--line))]') : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Node({ status }: { status: MilestoneStatus }) {
  if (status === 'completed') {
    return <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-accent-fg"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>;
  }
  if (status === 'in_progress') {
    return <span className="grid h-6 w-6 place-items-center rounded-full bg-info/15 ring-2 ring-info"><span className="h-2 w-2 animate-pulse rounded-full bg-info" /></span>;
  }
  return <span className="h-6 w-6 rounded-full border-2 border-dashed border-faint/70 bg-surface" />;
}

export function MilestonesPanel({ project, relation, onChange }: { project: Project; relation: Relation; onChange: () => void }) {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(
    () => api.get<{ progress: Progress; milestones: Milestone[] }>(`/projects/${project.id}/milestones`), [project.id]);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState<number | 'add' | 'accept' | null>(null);
  const [confirmAccept, setConfirmAccept] = useState(false);

  const worker = ['university', 'assignee'].includes(relation);
  const editable = worker && ['assigned', 'in_progress'].includes(project.status);
  const milestones = data?.milestones || [];
  const total = data?.progress.total_milestones ?? 0;
  const done = data?.progress.completed_milestones ?? 0;
  const canAccept = relation === 'owner' && project.status === 'in_progress' && total > 0 && done === total;

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy('add');
    try {
      await api.post(`/projects/${project.id}/milestones`, { title, due_date: due || null });
      setTitle(''); setDue('');
      await reload(); onChange();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not add milestone'); }
    finally { setBusy(null); }
  }

  async function setStatus(m: Milestone, status: MilestoneStatus) {
    setBusy(m.id);
    try {
      await api.patch(`/milestones/${m.id}`, { status });
      if (status === 'completed') toast.success(`“${m.title}” marked done`);
      await reload(); onChange();
    }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Could not update'); }
    finally { setBusy(null); }
  }

  async function accept() {
    setBusy('accept');
    try {
      await api.patch(`/projects/${project.id}/accept`);
      toast.success('Project accepted and marked complete');
      setConfirmAccept(false); onChange();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not accept'); }
    finally { setBusy(null); }
  }

  return (
    <Panel icon={Flag} title="Milestones" description="Progress is the share of milestones marked done. Everyone on the project sees the same bar.">
      {loading ? <Skeleton className="h-28 w-full" /> : error ? <ErrorState message={error} retry={reload} /> : (
        <div className="space-y-5">
          <ProgressTrack total={total} done={done} />

          {milestones.length > 0 && (
            <ol className="relative">
              {milestones.map((m, i) => {
                const overdue = m.status !== 'completed' && isPast(m.due_date);
                return (
                  <li key={m.id} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < milestones.length - 1 && (
                      <span className={cn('absolute left-[11px] top-7 bottom-0 w-0.5 rounded-full', m.status === 'completed' ? 'bg-accent/50' : 'bg-line')} />
                    )}
                    <Node status={m.status} />
                    <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3 rounded-xl border border-line px-4 py-3 transition-colors hover:bg-subtle">
                      <div className="min-w-0">
                        <p className={cn('text-sm font-medium', m.status === 'completed' && 'text-muted line-through decoration-faint')}>{m.title}</p>
                        {m.description && <p className="mt-0.5 text-[13px] text-muted">{m.description}</p>}
                        <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                          {m.status === 'completed' && m.completed_at ? `Completed ${fmtDate(m.completed_at)}` : m.due_date ? `Due ${fmtDate(m.due_date)}` : 'No due date'}
                          {overdue && <Chip tone="danger">Overdue</Chip>}
                        </p>
                      </div>
                      {editable
                        ? <StatusSwitch value={m.status} disabled={busy === m.id} onChange={(v) => setStatus(m, v)} />
                        : <Chip tone={m.status === 'completed' ? 'accent' : m.status === 'in_progress' ? 'info' : 'neutral'}>{OPTIONS.find((o) => o.v === m.status)?.label}</Chip>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {!milestones.length && (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              {editable ? 'Break the work into 3–5 checkpoints, such as research, prototype and final report.' : 'The team hasn’t set milestones yet.'}
            </p>
          )}

          {editable && (
            <form onSubmit={add} className="flex flex-wrap items-end gap-2 rounded-xl bg-subtle p-3 ring-1 ring-inset ring-line">
              <div className="min-w-[200px] flex-1"><Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New milestone, e.g. Prototype" aria-label="Milestone title" /></div>
              <div className="w-44"><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" /></div>
              <Button type="submit" variant="secondary" icon={Plus} loading={busy === 'add'}>Add</Button>
            </form>
          )}

          {canAccept && (
            <Callout tone="accent" title="All milestones are done">
              {!confirmAccept ? (
                <div className="mt-2"><Button icon={Trophy} onClick={() => setConfirmAccept(true)}>Review and accept final work</Button></div>
              ) : (
                <div className="mt-2 space-y-3">
                  <p>Accepting marks the project complete. Check the files and discussion first.</p>
                  <div className="flex gap-2">
                    <Button loading={busy === 'accept'} onClick={accept}>Accept and complete</Button>
                    <Button variant="ghost" onClick={() => setConfirmAccept(false)}>Not yet</Button>
                  </div>
                </div>
              )}
            </Callout>
          )}
          {project.status === 'completed' && <Callout tone="accent" title="Project completed">The company accepted the final work.</Callout>}
        </div>
      )}
    </Panel>
  );
}
