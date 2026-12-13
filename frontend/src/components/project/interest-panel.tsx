'use client';
import { FormEvent, useState } from 'react';
import { Heart, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { MyInterest, Project } from '@/lib/types';
import { fmtDate, isPast } from '@/lib/utils';
import { useToast } from '../toast';
import { Button, Callout, Chip, INTEREST_CHIP, Panel, Skeleton, Textarea } from '../ui';

export function InterestPanel({ project }: { project: Project }) {
  const { user } = useAuth();
  const toast = useToast();
  const mine = useAsync(() => api.get<MyInterest[]>('/interests/mine'), []);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const existing = mine.data?.find((i) => i.project_id === project.id);
  const closed = isPast(project.interest_deadline);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/projects/${project.id}/interest`, { message });
      toast.success('Interest sent to your university admin');
      await mine.reload();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not send interest'); }
    finally { setBusy(false); }
  }

  if (mine.loading) return <Panel icon={Heart} title="Your interest"><Skeleton className="h-20 w-full" /></Panel>;

  if (existing) {
    const c = INTEREST_CHIP[existing.status];
    return (
      <Panel icon={Heart} title="Your interest" action={<Chip tone={c.tone}>{c.label}</Chip>}>
        <p className="text-sm text-muted">
          Sent on {fmtDate(existing.created_at)}. Your university admin decides which students are put forward to the company.
        </p>
        {existing.message && <p className="mt-3 rounded-lg bg-ink/[0.04] px-3 py-2 text-sm">“{existing.message}”</p>}
        {existing.status === 'shortlisted' && (
          <p className="mt-3 text-sm text-accent-dark">You’re on your university’s shortlist for this problem.</p>
        )}
      </Panel>
    );
  }

  if (!user?.isVerified) {
    return <Callout tone="warn" title="Verification needed">Your university admin has to verify your account before you can show interest.</Callout>;
  }
  if (closed) return <Callout title="Interest has closed">Students could show interest until {fmtDate(project.interest_deadline)}.</Callout>;

  return (
    <Panel icon={Heart} title="Show interest" description="Goes to your university admin only. Tell them why you’re a good fit.">
      <form onSubmit={submit} className="space-y-3">
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
          placeholder="Relevant coursework, projects, or skills for this problem…" aria-label="Message to your university" />
        <Button type="submit" icon={Send} loading={busy}>Send interest</Button>
      </form>
    </Panel>
  );
}
