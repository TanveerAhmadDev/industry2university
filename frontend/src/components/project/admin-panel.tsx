'use client';
import { FormEvent, useEffect, useState } from 'react';
import { Send, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { Application, Interest, InterestStatus, Project } from '@/lib/types';
import { cn, fmtDate, isPast } from '@/lib/utils';
import { useToast } from '../toast';
import {
  APPLICATION_CHIP, Avatar, Button, Callout, Chip, ErrorState, INTEREST_CHIP, Panel, Skeleton, Skills, Textarea,
} from '../ui';

/** University admin: review student interest, then apply on behalf of the university. */
export function AdminPanel({ project, onChange }: { project: Project; onChange: () => void }) {
  const toast = useToast();
  const interests = useAsync(() => api.get<Interest[]>(`/projects/${project.id}/interests`), [project.id]);
  const app = useAsync(() => api.get<Application | null>(`/projects/${project.id}/my-application`), [project.id]);

  const [selected, setSelected] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const open = project.status === 'open';
  const shortlisted = (interests.data || []).filter((i) => i.status === 'shortlisted');
  const a = app.data;
  const canApply = open && !isPast(project.application_deadline) && (!a || a.status === 'changes_requested');

  // When changes were requested, start from the previous submission
  useEffect(() => {
    if (a?.status === 'changes_requested') {
      setSelected(a.students.map((s) => s.id));
      setNote(a.note || '');
    }
  }, [a]);

  async function setStatus(i: Interest, status: InterestStatus) {
    setBusyId(i.id);
    try {
      await api.patch(`/interests/${i.id}/status`, { status });
      if (status !== 'shortlisted') setSelected((p) => p.filter((x) => x !== i.student_id));
      await interests.reload();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not update'); }
    finally { setBusyId(null); }
  }

  async function apply(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/projects/${project.id}/apply`, { note, student_ids: selected });
      toast.success(a ? 'Application re-submitted' : 'Application sent to the company');
      await Promise.all([app.reload(), interests.reload()]);
      onChange();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not apply'); }
    finally { setSubmitting(false); }
  }

  return (
    <>
      <Panel
        icon={Users}
        title="Student interest"
        description={open ? 'Only students from your university appear here. Shortlist the ones you’d put forward.' : undefined}
      >
        {interests.loading ? <Skeleton className="h-24 w-full" /> : interests.error ? (
          <ErrorState message={interests.error} retry={interests.reload} />
        ) : !interests.data?.length ? (
          <p className="text-sm text-muted">No students from your university have shown interest yet.</p>
        ) : (
          <ul className="-my-4 divide-y divide-line">
            {interests.data.map((i) => {
              const c = INTEREST_CHIP[i.status];
              return (
                <li key={i.id} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                    <Avatar name={i.name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{i.name}</p>
                        <Chip tone={c.tone}>{c.label}</Chip>
                      </div>
                      <p className="mt-0.5 text-[13px] text-muted">{i.department || 'No department'} · {fmtDate(i.created_at)}</p>
                      <div className="mt-1.5"><Skills items={i.skills} max={5} /></div>
                      {i.message && <p className="mt-2 max-w-xl rounded-lg bg-ink/[0.04] px-3 py-2 text-sm">“{i.message}”</p>}
                    </div>
                    </div>
                    {open && (
                      <div className="flex gap-2">
                        {i.status !== 'shortlisted' && <Button size="sm" loading={busyId === i.id} onClick={() => setStatus(i, 'shortlisted')}>Shortlist</Button>}
                        {i.status === 'shortlisted' && <Button size="sm" variant="secondary" loading={busyId === i.id} onClick={() => setStatus(i, 'pending')}>Undo</Button>}
                        {i.status === 'pending' && <Button size="sm" variant="ghost" loading={busyId === i.id} onClick={() => setStatus(i, 'rejected')}>Pass</Button>}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel
        icon={Send}
        title="Your university’s application"
        action={a ? <Chip tone={APPLICATION_CHIP[a.status].tone}>{APPLICATION_CHIP[a.status].label}</Chip> : undefined}
      >
        {app.loading ? <Skeleton className="h-24 w-full" /> : (
          <div className="space-y-4">
            {a?.status === 'changes_requested' && (
              <Callout tone="warn" title="The company asked for changes">{a.review_comment}</Callout>
            )}
            {a?.status === 'rejected' && (
              <Callout tone="danger" title="Not selected">{a.review_comment || 'The company chose another university for this problem.'}</Callout>
            )}
            {a?.status === 'awarded' && <Callout tone="accent" title="Awarded to your university">Assign students from your shortlist below.</Callout>}

            {a && !canApply && (
              <div>
                <p className="text-sm text-muted">Submitted {fmtDate(a.created_at)} with {a.students.length} student{a.students.length === 1 ? '' : 's'}.</p>
                {a.note && <p className="mt-2 border-l-2 border-line pl-3 text-sm">{a.note}</p>}
                <ul className="mt-3 flex flex-wrap gap-2">
                  {a.students.map((s) => <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-[13px]"><Avatar name={s.name} size="xs" />{s.name}</li>)}
                </ul>
                {a.status === 'applied' && <p className="mt-3 text-sm text-muted">Waiting for the company to review.</p>}
              </div>
            )}

            {!a && !open && <p className="text-sm text-muted">Your university didn’t apply to this problem.</p>}
            {!a && open && isPast(project.application_deadline) && <Callout title="Applications have closed">The deadline was {fmtDate(project.application_deadline)}.</Callout>}

            {canApply && (
              <form onSubmit={apply} className="space-y-4">
                {!a && <p className="text-sm text-muted">Choose which shortlisted students to put forward, and tell the company why your university is the right fit.</p>}
                {shortlisted.length === 0 ? (
                  <p className="rounded-md border border-dashed border-line px-4 py-3 text-sm text-muted">Shortlist at least one student above to apply.</p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                    {shortlisted.map((s) => (
                      <li key={s.student_id}>
                        <label className={cn('flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-subtle')}>
                          <input type="checkbox" checked={selected.includes(s.student_id)}
                            onChange={(e) => setSelected((p) => e.target.checked ? [...p, s.student_id] : p.filter((x) => x !== s.student_id))} />
                          <Avatar name={s.name} size="xs" />
                          <span className="font-medium">{s.name}</span>
                          <span className="text-muted">{s.department}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4}
                  placeholder="How would your team approach this? Timeline, supervision, relevant labs…" aria-label="Application note" />
                <Button type="submit" loading={submitting} disabled={!selected.length}>
                  {a ? 'Re-submit application' : `Apply with ${selected.length || ''} student${selected.length === 1 ? '' : 's'}`.replace('  ', ' ')}
                </Button>
              </form>
            )}
          </div>
        )}
      </Panel>
    </>
  );
}
