'use client';
import Link from 'next/link';
import { ArrowRight, Building2, Check, GraduationCap, LayoutGrid, MessageSquare, Search, Target, Users } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Brand, BrandMark } from '@/components/brand';
import { Kbd, ProgressTrack, Skills, StatusBadge } from '@/components/ui';
import type { ProjectStatus } from '@/lib/types';

const STEPS = [
  { who: 'Company', icon: Building2, text: 'Posts a real problem with the skills it needs, a budget and deadlines, open to every university or only invited ones.' },
  { who: 'Student', icon: GraduationCap, text: 'Browses open problems and sends a short note of interest. The note goes to their own university, not to the company.' },
  { who: 'University', icon: Users, text: 'The admin reviews its students’ interest, shortlists the strongest few, and applies on the university’s behalf.' },
  { who: 'Company', icon: Target, text: 'Compares applications side by side, asks for changes where needed, and awards the problem to one university.' },
  { who: 'Everyone', icon: MessageSquare, text: 'The awarded university assigns students. The team works through milestones, and all three sides see the same progress.' },
];

const AUDIENCES = [
  { icon: Building2, title: 'Companies', points: ['A vetted shortlist from each university', 'Side-by-side application review', 'Milestone progress without chasing'] },
  { icon: GraduationCap, title: 'Universities', points: ['See every student who enrolls', 'Control which students are put forward', 'Every awarded project in one place'] },
  { icon: Users, title: 'Students', points: ['Work on real industry briefs', 'Milestones the company can see', 'Your university stays involved'] },
];

const PREVIEW: { title: string; company: string; status: ProjectStatus; skills: string[]; done: number; total: number }[] = [
  { title: 'Low-cost soil-moisture controller', company: 'Acme Agritech', status: 'in_progress', skills: ['iot', 'embedded c', 'react'], done: 3, total: 5 },
  { title: 'Crop disease detection from leaf photos', company: 'Acme Agritech', status: 'open', skills: ['python', 'ml'], done: 0, total: 0 },
  { title: 'Patient queue display for rural clinics', company: 'CareLink', status: 'assigned', skills: ['react', 'node'], done: 0, total: 4 },
  { title: 'Cold-chain temperature logger', company: 'CareLink', status: 'completed', skills: ['iot', 'flutter'], done: 4, total: 4 },
];

/** A static picture of the dashboard, built from the app's own components */
function ProductPreview() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-pop" aria-hidden>
      <div className="flex h-8 items-center gap-1.5 border-b border-line bg-subtle px-3">
        {[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-ink/15" />)}
        <span className="mx-auto rounded-md border border-line bg-surface px-8 text-[11px] leading-5 text-faint">itu.app/dashboard</span>
      </div>
      <div className="grid grid-cols-[150px_1fr] max-sm:grid-cols-1">
        <div className="space-y-px bg-side p-2.5 text-[12px] text-side-muted max-sm:hidden">
          <div className="mb-3 flex items-center gap-1.5 px-1.5 pt-1 font-semibold text-side-ink"><BrandMark className="h-4 w-4" />ITU</div>
          <div className="flex h-7 items-center gap-2 rounded-md bg-white/[0.08] px-2 text-side-ink"><LayoutGrid className="h-3.5 w-3.5 text-accent" />Your problems</div>
          <div className="flex h-7 items-center gap-2 px-2"><Search className="h-3.5 w-3.5" />Post a problem</div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-[13px] font-semibold">Your problems</p>
            <span className="inline-flex h-6 items-center rounded-md bg-accent px-2 text-[11px] font-medium text-accent-fg">Post a problem</span>
          </div>
          <ul className="divide-y divide-line">
            {PREVIEW.map((p) => (
              <li key={p.title} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 sm:grid-cols-[1fr_96px_auto]">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium">{p.title}</p>
                  <div className="mt-1 flex items-center gap-2"><span className="text-[11px] text-muted">{p.company}</span><Skills items={p.skills} max={2} /></div>
                </div>
                <ProgressTrack total={p.total} done={p.done} showLabel={false} className="max-sm:hidden" />
                <StatusBadge status={p.status} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const primary = user ? { href: '/dashboard', label: 'Open dashboard' } : { href: '/register', label: 'Create a free account' };

  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <Brand />
          <nav className="flex items-center gap-1 text-[13px]" aria-label="Main">
            <a href="#how" className="hidden h-8 items-center rounded-lg px-3 text-muted hover:text-ink sm:inline-flex">How it works</a>
            {!user && <Link href="/login" className="inline-flex h-8 items-center rounded-lg px-3 text-muted hover:text-ink">Sign in</Link>}
            <Link href={primary.href} className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 font-medium text-accent-fg hover:bg-accent/90">
              {user ? 'Dashboard' : 'Get started'} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative border-b border-line">
          <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 sm:pt-24">
            <div className="max-w-3xl animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Industry · University · Students
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[3.5rem]">
                Real company problems, solved by university teams.
              </h1>
              <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
                Companies post a problem. Universities decide which of their students are ready for it.
                Everyone follows the same milestones until the work is accepted.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <Link href={primary.href} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent/90">
                  {primary.label} <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#how" className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-subtle">See how it works</a>
                <span className="ml-1 hidden items-center gap-1.5 text-xs text-muted sm:inline-flex">Jump anywhere with <Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
              </div>
            </div>
            <div className="mt-14 animate-fade-up" style={{ animationDelay: '80ms' }}>
              <ProductPreview />
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-14 px-5 py-20">
          <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
            <div>
              <p className="text-xs font-medium text-accent">How it works</p>
              <h2 className="mt-2 text-2xl font-semibold">From posted problem to accepted work</h2>
              <p className="mt-3 text-[13px] text-muted">
                The university sits in the middle on purpose. Companies deal with one institution, and institutions stay in charge of which students take part.
              </p>
            </div>
            <ol className="divide-y divide-line border-y border-line">
              {STEPS.map((s, i) => (
                <li key={i} className="grid grid-cols-[32px_120px_1fr] items-start gap-3 py-4 max-sm:grid-cols-[32px_1fr]">
                  <span className="pt-0.5 font-mono text-xs text-faint">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex items-center gap-2 text-[13px] font-semibold"><s.icon className="h-4 w-4 text-muted" />{s.who}</span>
                  <p className="text-[13px] text-muted max-sm:col-start-2">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl divide-line px-5 md:grid-cols-3 md:divide-x">
            {AUDIENCES.map((a) => (
              <div key={a.title} className="py-10 md:px-8 md:first:pl-0 md:last:pr-0">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><a.icon className="h-4 w-4 text-accent" />For {a.title.toLowerCase()}</h3>
                <ul className="mt-4 space-y-2.5">
                  {a.points.map((p) => <li key={p} className="flex gap-2 text-[13px] text-muted"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />{p}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-side px-8 py-10 text-side-ink sm:px-10">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Ready to put a team on a real problem?</h2>
              <p className="mt-1.5 text-[13px] text-side-muted">Create an account as a company, a university or a student.</p>
            </div>
            <div className="flex items-center gap-4">
              <Link href={primary.href} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent/90">
                {primary.label} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted">
          <Brand />
          <span>Industry–university project platform</span>
        </div>
      </footer>
    </div>
  );
}
