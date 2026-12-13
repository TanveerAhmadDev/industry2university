'use client';
import { useState } from 'react';
import { UsersRound } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { Application, Assignment, Project, Relation } from '@/lib/types';
import { fmtDate } from '@/lib/utils';
import { useToast } from '../toast';
import { Avatar, Button, Panel, Skeleton } from '../ui';

export function TeamPanel({ project, relation, onChange }: { project: Project; relation: Relation; onChange: () => void }) {
  const toast = useToast();
  const team = useAsync(() => api.get<Assignment[]>(`/projects/${project.id}/assignments`), [project.id]);
  const canAssign = relation === 'university' && ['awarded', 'assigned'].includes(project.status);
  const app = useAsync(
    () => (canAssign ? api.get<Application | null>(`/projects/${project.id}/my-application`) : Promise.resolve(null)),
    [project.id, canAssign],
  );
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const assignedIds = new Set((team.data || []).map((t) => t.student_id));
  const candidates = (app.data?.students || []).filter((s) => !assignedIds.has(s.id));

  async function assign() {
    setBusy(true);
    try {
      await api.post(`/projects/${project.id}/assign`, { student_ids: selected });
      toast.success('Students assigned');
      setSelected([]);
      await team.reload();
      onChange();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not assign'); }
    finally { setBusy(false); }
  }

  return (
    <Panel icon={UsersRound} title="Team" description={canAssign && !team.data?.length ? 'Choose who works on this project from your shortlisted students.' : undefined}>
      {team.loading ? <Skeleton className="h-16 w-full" /> : (
        <div className="space-y-5">
          {team.data?.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {team.data.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-sm">
                  <Avatar name={t.name} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.name}</span><span className="block truncate text-xs text-muted">{t.department || 'No department'}</span></span>
                  <span className="shrink-0 text-xs text-faint">Since {fmtDate(t.assigned_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              {project.status === 'awarded' ? 'The university hasn’t assigned students yet.' : 'No students assigned.'}
            </p>
          )}

          {canAssign && candidates.length > 0 && (
            <div className="space-y-3">
              <p className="text-[13px] font-medium">{team.data?.length ? 'Add more students' : 'Assign students'}</p>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {candidates.map((s) => (
                  <li key={s.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-subtle">
                      <input type="checkbox" checked={selected.includes(s.id)}
                        onChange={(e) => setSelected((p) => e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id))} />
                      <Avatar name={s.name} size="xs" /><span className="font-medium">{s.name}</span><span className="text-muted">{s.department}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <Button onClick={assign} loading={busy} disabled={!selected.length}>
                Assign {selected.length || ''} selected
              </Button>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
