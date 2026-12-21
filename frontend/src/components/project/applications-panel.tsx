'use client';
import { useState } from 'react';
import { Building2, Gavel } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { Application, Project } from '@/lib/types';
import { fmtDate } from '@/lib/utils';
import { useToast } from '../toast';
import { APPLICATION_CHIP, Avatar, Button, Callout, Chip, EmptyState, ErrorState, Panel, Skeleton, Skills, Textarea } from '../ui';

type Mode = null | 'award' | 'changes' | 'reject';

function ApplicationCard({ app, project, onDone }: { app: Application; project: Project; onDone: () => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const chip = APPLICATION_CHIP[app.status];
  const actionable = project.status === 'open' && app.status === 'applied';

  async function run() {
    setBusy(true);
    try {
      if (mode === 'award') {
        await api.post(`/projects/${project.id}/award`, { application_id: app.id });
        toast.success(`Awarded to ${app.university_name}`);
      } else {
        await api.patch(`/applications/${app.id}/review`, { action: mode === 'changes' ? 'request_changes' : 'reject', comment });
        toast.success(mode === 'changes' ? 'Changes requested' : 'Application declined');
      }
      setMode(null); setComment(''); onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Action failed'); }
    finally { setBusy(false); }
  }

  return (
    <li className={`rounded-lg border p-4 transition-colors ${app.status === 'awarded' ? 'border-success/40 bg-success/[0.05]' : 'border-line'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={app.university_name || 'University'} className="rounded-xl" />
          <h3 className="font-semibold">{app.university_name}</h3>
          <Chip tone={chip.tone}>{chip.label}</Chip>
        </div>
        <span className="text-xs text-muted">Applied {fmtDate(app.created_at)}</span>
      </div>

      {app.note && <p className="mt-3 max-w-2xl rounded-lg bg-ink/[0.04] px-3 py-2 text-sm">{app.note}</p>}

      <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
        <p className="border-b border-line bg-subtle px-4 py-2 text-xs font-medium text-muted">Proposed team · {app.students.length}</p>
        <ul className="divide-y divide-line">
          {app.students.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span className="flex items-center gap-2"><Avatar name={s.name} size="xs" /><span className="font-medium">{s.name}</span><span className="text-muted">{s.department}</span></span>
              <Skills items={s.skills} max={4} />
            </li>
          ))}
        </ul>
      </div>

      {app.review_comment && <p className="mt-3 text-[13px] text-muted">Your note: “{app.review_comment}”</p>}

      {actionable && mode === null && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button icon={Gavel} onClick={() => setMode('award')}>Award to this university</Button>
          <Button variant="secondary" onClick={() => setMode('changes')}>Request changes</Button>
          <Button variant="ghost" onClick={() => setMode('reject')}>Decline</Button>
        </div>
      )}

      {actionable && mode === 'award' && (
        <div className="mt-4 space-y-3">
          <Callout tone="warn" title={`Award to ${app.university_name}?`}>
            Every other application will be declined. The university then assigns its students and work begins.
          </Callout>
          <div className="flex gap-2">
            <Button loading={busy} onClick={run}>Confirm award</Button>
            <Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {actionable && (mode === 'changes' || mode === 'reject') && (
        <div className="mt-4 space-y-3">
          <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} autoFocus aria-label="Reason"
            placeholder={mode === 'changes' ? 'What should the university change or add?' : 'Reason for declining (the university will see this)'} />
          <div className="flex gap-2">
            <Button loading={busy} disabled={!comment.trim()} variant={mode === 'reject' ? 'danger' : 'primary'} onClick={run}>
              {mode === 'changes' ? 'Send request' : 'Decline application'}
            </Button>
            <Button variant="ghost" onClick={() => { setMode(null); setComment(''); }}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function ApplicationsPanel({ project, onChange }: { project: Project; onChange: () => void }) {
  const { data, loading, error, reload } = useAsync(() => api.get<Application[]>(`/projects/${project.id}/applications`), [project.id]);

  return (
    <Panel icon={Building2} title="University applications" description={project.status === 'open' ? 'Compare the teams each university would put forward.' : undefined}>
      {loading ? <Skeleton className="h-32 w-full" /> : error ? <ErrorState message={error} retry={reload} /> : !data?.length ? (
        <EmptyState title="No applications yet">Universities are reviewing their students’ interest. Applications appear here as they come in.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.map((a) => <ApplicationCard key={a.id} app={a} project={project} onDone={() => { reload(); onChange(); }} />)}
        </ul>
      )}
    </Panel>
  );
}
