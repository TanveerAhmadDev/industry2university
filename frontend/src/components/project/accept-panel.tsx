'use client';
import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';
import { useToast } from '../toast';
import { Button, Panel } from '../ui';

/** The company's way to close a project once it is happy with the result. */
export function AcceptPanel({ project, onChange }: { project: Project; onChange: () => void }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function accept() {
    setBusy(true);
    try {
      await api.patch(`/projects/${project.id}/accept`);
      toast.success('Project accepted and marked complete');
      onChange();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not accept'); }
    finally { setBusy(false); }
  }

  return (
    <Panel icon={Trophy} title="Accept final work" description="Check the shared files and discussion first. Accepting marks the project complete.">
      {!confirm ? <Button onClick={() => setConfirm(true)}>Accept final work</Button> : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13px]">This can’t be undone.</span>
          <Button loading={busy} onClick={accept}>Accept and complete</Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>Not yet</Button>
        </div>
      )}
    </Panel>
  );
}
