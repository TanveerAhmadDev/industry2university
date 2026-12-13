'use client';
import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, Building2, Check, GraduationCap, MessageSquare, ShieldCheck, Sparkles, Target, Users,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Brand } from '@/components/brand';
import { Avatar, AvatarStack, Chip, ProgressTrack, StatusBadge } from '@/components/ui';

const STEPS = [
  { who: 'Company', icon: Building2, text: 'Posts a real problem with the skills it needs, a budget and deadlines — open to every university or only invited ones.' },
  { who: 'Student', icon: GraduationCap, text: 'Browses open problems and sends a short note of interest. The note goes to their own university, not to the company.' },
  { who: 'University', icon: Users, text: 'The admin reviews its students’ interest, shortlists the strongest few, and applies on the university’s behalf.' },
  { who: 'Company', icon: Target, text: 'Compares applications side by side, asks for changes where needed, and awards the problem to one university.' },
  { who: 'Everyone', icon: MessageSquare, text: 'The awarded university assigns students. The team works through milestones, and all three sides see the same progress.' },
];

const AUDIENCES = [
  { icon: Building2, title: 'For companies', points: ['A vetted shortlist from each university', 'Side-by-side application review', 'Milestone progress without chasing'] },
  { icon: GraduationCap, title: 'For universities', points: ['Verify who represents you', 'Control which students are put forward', 'Every awarded project in one place'] },
  { icon: Users, title: 'For students', points: ['Work on real industry briefs', 'Milestones the company can see', 'Your university stays involved'] },
];

export default function Landing() {
  const { user } = useAuth();
  const primary = user
    ? { href: '/dashboard', label: 'Open dashboard' }
    : { href: '/register', label: 'Create a free account' };

  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-transparent bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Brand />
          <nav className="flex items-center gap-2 text-sm">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">How it works</a>
            {!user && <Link href="/login" className="rounded-lg px-3 py-2 text-muted hover:text-ink">Sign in</Link>}
            <Link href={primary.href} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 font-medium text-accent-fg shadow-card hover:bg-accent-dark">
              {user ? 'Dashboard' : 'Get started'} <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative">
        <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-6 pb-24 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted shadow-card">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> Industry · University · Students
            </span>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.06] sm:text-[3.4rem]">
              Real company problems,<br />
              <span className="bg-gradient-to-r from-accent to-info bg-clip-text text-transparent">solved by university teams.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted">
              Companies post a problem. Universities decide which of their students are ready for it.
              Everyone follows the same milestones until the work is accepted.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={primary.href} className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 font-medium text-accent-fg shadow-lift transition-transform hover:-translate-y-0.5 hover:bg-accent-dark">
                {primary.label} <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how" className="inline-flex h-11 items-center rounded-lg border border-line bg-surface px-5 font-medium shadow-card hover:bg-subtle">See how it works</a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {['Verified students only', 'One admin per university', 'Shared milestone progress'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-accent" />{t}</span>
              ))}
            </div>
          </div>

          {/* Product preview, built from the real components */}
          <div className="relative animate-fade-up" style={{ animationDelay: '120ms' }}>
            <div className="absolute -right-4 -top-5 z-10 hidden rounded-xl border border-line bg-surface px-3 py-2 shadow-pop sm:flex sm:items-center sm:gap-2 animate-fade-up" style={{ animationDelay: '450ms' }}>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-fg"><Check className="h-4 w-4" strokeWidth={3} /></span>
              <div className="text-xs"><p className="font-medium">Milestone done</p><p className="text-muted">Dashboard prototype</p></div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-1.5 shadow-pop">
              <div className="rounded-xl border border-line">
                <div className="flex items-center justify-between border-b border-line px-5 py-3">
                  <span className="flex items-center gap-2 text-xs text-muted"><Avatar name="Acme Agritech" size="xs" className="rounded-md" />Acme Agritech</span>
                  <StatusBadge status="in_progress" size="sm" />
                </div>
                <div className="space-y-5 px-5 py-5">
                  <div>
                    <h3 className="text-lg font-semibold">Low-cost soil-moisture controller</h3>
                    <p className="mt-1 text-sm text-muted">Firmware and a small dashboard for farms with intermittent connectivity.</p>
                  </div>
                  <ProgressTrack total={5} done={3} />
                  <ul className="divide-y divide-line rounded-lg border border-line text-sm">
                    {[['Requirements & field visit', true], ['Sensor firmware', true], ['Dashboard prototype', true], ['Pilot on two farms', false], ['Final report', false]].map(([t, d]) => (
                      <li key={t as string} className="flex items-center justify-between px-3 py-2">
                        <span className={d ? 'text-muted line-through decoration-faint' : ''}>{t as string}</span>
                        {d ? <Chip tone="accent">Done</Chip> : <Chip>To do</Chip>}
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="flex items-center gap-2"><AvatarStack names={['Sara Khan', 'Ali Raza', 'Hina Noor']} /> Northfield University</span>
                    <span>due 30 Jun</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <p className="text-sm font-medium text-accent">How it works</p>
          <h2 className="mt-2 max-w-md text-3xl font-semibold">From posted problem to accepted work</h2>
          <p className="mt-3 max-w-lg text-muted">
            The university sits in the middle on purpose. Companies deal with one institution, and institutions stay in charge of which students take part.
          </p>
          <ol className="mt-12 grid gap-4 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={i} className="relative rounded-xl border border-line bg-canvas/60 p-5">
                <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, '0')}</span>
                <span className="mt-3 grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-accent-dark"><s.icon className="h-[18px] w-[18px]" /></span>
                <p className="mt-3 text-sm font-semibold">{s.who}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-6 py-20 md:grid-cols-3">
        {AUDIENCES.map((a) => (
          <div key={a.title} className="rounded-2xl border border-line bg-surface p-6 shadow-card">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent-dark"><a.icon className="h-5 w-5" /></span>
            <h3 className="mt-4 font-semibold">{a.title}</h3>
            <ul className="mt-3 space-y-2">
              {a.points.map((p) => <li key={p} className="flex gap-2 text-sm text-muted"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{p}</li>)}
            </ul>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="relative overflow-hidden rounded-2xl bg-accent px-8 py-12 text-accent-fg sm:px-12">
          <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">Ready to put a team on a real problem?</h2>
              <p className="mt-2 opacity-80">Create an account as a company, a university or a student.</p>
            </div>
            <Link href={primary.href} className="inline-flex h-11 items-center gap-2 rounded-lg bg-surface px-5 font-medium text-ink shadow-lift hover:bg-subtle">
              {primary.label} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm text-muted">
          <Brand />
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" />Industry–university project platform</span>
        </div>
      </footer>
    </div>
  );
}
