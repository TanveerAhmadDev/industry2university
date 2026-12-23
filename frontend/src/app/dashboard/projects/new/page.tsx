'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Rocket } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Project } from '@/lib/types';
import { cn, fmtDate, money } from '@/lib/utils';
import { useToast } from '@/components/toast';
import { AttachmentPicker, Draft, sendDrafts } from '@/components/project/attachments';
import { VoiceInput } from '@/components/voice-input';
import { Button, Callout, Card, Field, Input, PageHeader, StatusBadge, Textarea } from '@/components/ui';

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-5 animate-fade-up">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md border border-line bg-subtle font-mono text-[11px] font-medium text-muted">{n}</span>
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </Card>
  );
}

export default function NewProjectPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [f, setF] = useState({ title: '', description: '', budget: '', deadline: '' });
  const [attachments, setAttachments] = useState<Draft[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user?.role !== 'industry') return null;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const p = await api.post<Project>('/projects', {
        title: f.title, description: f.description,
        budget: f.budget ? Number(f.budget) : null, deadline: f.deadline || null,
      });
      const { failed, reason } = await sendDrafts(p.id, attachments, true);
      toast.success('Problem posted');
      // The problem is live either way; anything that failed can be added again from its page
      if (failed.length) toast.error(`Not attached: ${failed.map((d) => d.name).join(', ')}. ${reason}`);
      router.push(`/dashboard/projects/${p.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not post the problem'); setBusy(false); }
  }

  return (
    <>
      <Link href="/dashboard" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Your problems</Link>
      <PageHeader title="Post a problem" description="Be specific about the outcome you want. Universities decide who to put forward based on this brief." />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={submit} className="space-y-5">
        {error && <Callout tone="danger">{error}</Callout>}

        <Section n={1} title="The brief" hint="Context, constraints, and what a good result looks like.">
          <Field label="Title"><Input required maxLength={250} value={f.title} onChange={set('title')} placeholder="e.g. Low-cost soil-moisture controller for small farms" /></Field>
          <Field label="What needs solving?" hint={`${f.description.length} characters · aim for at least a short paragraph.`}>
            <Textarea required rows={7} dir="auto" value={f.description} onChange={set('description')} />
          </Field>
          <VoiceInput value={f.description} onChange={(description) => setF((p) => ({ ...p, description }))} className="-mt-2" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Budget (USD)" hint="Optional."><Input type="number" min={0} value={f.budget} onChange={set('budget')} placeholder="5000" /></Field>
            <Field label="Project due date"><Input type="date" value={f.deadline} onChange={set('deadline')} /></Field>
          </div>
        </Section>

        <Section n={2} title="Files and links" hint="Optional. Specs, photos, data or a web page that explains the problem. Everyone who can see the problem can open them.">
          <AttachmentPicker value={attachments} onChange={setAttachments} disabled={busy} />
        </Section>

        <div className="flex items-center gap-3 pt-1">
          <Button type="submit" size="lg" icon={Rocket} loading={busy}>Post problem</Button>
          <Link href="/dashboard"><Button type="button" variant="ghost">Cancel</Button></Link>
        </div>
      </form>

      {/* Live preview: shows how students and universities will see the card */}
      <aside className="hidden lg:block">
        <div className="sticky top-8 space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-faint">Live preview</p>
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-[13px] text-muted">Your company</span>
              <StatusBadge status="open" size="sm" />
            </div>
            <h3 className={cn('mt-4 font-semibold leading-snug', !f.title && 'text-faint')}>{f.title || 'Your problem title'}</h3>
            <p dir="auto" className={cn('mt-1.5 line-clamp-4 text-[13px]', f.description ? 'text-muted' : 'text-faint')}>{f.description || 'A short description of the problem appears here.'}</p>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
              <span>{f.deadline ? `Due ${fmtDate(f.deadline)}` : 'No due date'}{attachments.length > 0 && ` · ${attachments.length} attached`}</span>
              {f.budget && <span className="font-medium text-ink">{money(f.budget)}</span>}
            </div>
          </Card>
          <Callout tone="accent" title="Tip">A clear outcome and a realistic due date get the strongest university shortlists.</Callout>
        </div>
      </aside>
      </div>
    </>
  );
}
