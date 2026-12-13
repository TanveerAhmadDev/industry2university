'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe2, Lock, Rocket } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { Project, University } from '@/lib/types';
import { cn, fmtDate, money } from '@/lib/utils';
import { useToast } from '@/components/toast';
import { TagInput } from '@/components/tag-input';
import { Button, Callout, Card, Field, Input, PageHeader, Skills, StatusBadge, Textarea } from '@/components/ui';

const toIso = (v: string) => (v ? new Date(v).toISOString() : null);

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-6 animate-fade-up">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent-dark">{n}</span>
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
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
  const unis = useAsync(() => api.get<University[]>('/universities'), []);

  const [f, setF] = useState({ title: '', description: '', budget: '', deadline: '', interest: '', application: '' });
  const [skills, setSkills] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'all_universities' | 'invited_only'>('all_universities');
  const [invited, setInvited] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user?.role !== 'industry') return null;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (visibility === 'invited_only' && !invited.length) { setError('Choose at least one university to invite.'); return; }
    if (f.interest && f.application && new Date(f.interest) > new Date(f.application)) {
      setError('Student interest must close before university applications do.'); return;
    }
    setBusy(true);
    try {
      const p = await api.post<Project>('/projects', {
        title: f.title, description: f.description, skills_required: skills,
        budget: f.budget ? Number(f.budget) : null, deadline: f.deadline || null,
        interest_deadline: toIso(f.interest), application_deadline: toIso(f.application),
        visibility, invited_university_ids: invited,
      });
      toast.success('Problem posted');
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
            <Textarea required rows={7} value={f.description} onChange={set('description')} />
          </Field>
          <Field label="Skills needed" hint="Press Enter or comma after each one.">
            <TagInput value={skills} onChange={setSkills} placeholder="Embedded C, React, data analysis…" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Budget (USD)" hint="Optional."><Input type="number" min={0} value={f.budget} onChange={set('budget')} placeholder="5000" /></Field>
            <Field label="Project due date"><Input type="date" value={f.deadline} onChange={set('deadline')} /></Field>
          </div>
        </Section>

        <Section n={2} title="Timeline for selection" hint="Deadlines stop projects sitting in limbo. Leave blank for no deadline.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Student interest closes"><Input type="datetime-local" value={f.interest} onChange={set('interest')} /></Field>
            <Field label="University applications close"><Input type="datetime-local" value={f.application} onChange={set('application')} /></Field>
          </div>
        </Section>

        <Section n={3} title="Who can see it">
          <div className="grid gap-2 sm:grid-cols-2">
            {([['all_universities', 'Every university', 'Open to all registered universities.', Globe2], ['invited_only', 'Invited universities', 'Only the ones you choose.', Lock]] as const).map(([k, t, d, I]) => (
              <button key={k} type="button" onClick={() => setVisibility(k)} aria-pressed={visibility === k}
                className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all', visibility === k ? 'border-accent bg-accent-soft/60 shadow-glow' : 'border-line bg-surface hover:border-faint')}>
                <I className={cn('mt-0.5 h-4 w-4', visibility === k ? 'text-accent' : 'text-faint')} />
                <span>
                  <span className="block text-sm font-medium">{t}</span>
                  <span className="block text-[13px] text-muted">{d}</span>
                </span>
              </button>
            ))}
          </div>
          {visibility === 'invited_only' && (
            <div className="max-h-56 divide-y divide-line overflow-auto rounded-xl border border-line bg-surface">
              {(unis.data || []).map((u) => (
                <label key={u.id} className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-subtle">
                  <input type="checkbox" checked={invited.includes(u.id)}
                    onChange={(e) => setInvited((p) => e.target.checked ? [...p, u.id] : p.filter((x) => x !== u.id))} />
                  <span>{u.name}</span>{u.city && <span className="text-muted">· {u.city}</span>}
                </label>
              ))}
              {!unis.data?.length && <p className="px-4 py-3 text-sm text-muted">No universities registered yet.</p>}
            </div>
          )}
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
            <p className={cn('mt-1.5 line-clamp-4 text-[13px]', f.description ? 'text-muted' : 'text-faint')}>{f.description || 'A short description of the problem appears here.'}</p>
            <div className="mt-3"><Skills items={skills} max={6} /></div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
              <span>{f.interest ? `Interest closes ${fmtDate(f.interest)}` : 'No interest deadline'}</span>
              {f.budget && <span className="font-medium text-ink">{money(f.budget)}</span>}
            </div>
          </Card>
          <Callout tone="accent" title="Tip">Clear outcomes and 3–5 named skills get the strongest university shortlists.</Callout>
        </div>
      </aside>
      </div>
    </>
  );
}
