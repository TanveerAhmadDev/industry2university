import { ReactNode } from 'react';
import { Building2, GraduationCap, Users } from 'lucide-react';
import { Brand } from './brand';
import { LIFECYCLE } from '@/lib/utils';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Brand />
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12 animate-fade-up">
          <h1 className="text-[1.75rem] font-semibold">{title}</h1>
          <p className="mb-8 mt-1.5 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
        <p className="text-xs text-faint">Industry · University · Students — one shared workspace.</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-accent lg:flex lg:flex-col lg:justify-center lg:px-14 lg:py-16">
        {/* decorative backdrop */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-black/10 blur-3xl" />

        <div className="relative max-w-md text-accent-fg">
          <p className="text-xs font-medium uppercase tracking-[0.16em] opacity-70">How a project moves</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight">Real company problems, solved by university teams.</h2>

          <ol className="mt-10 space-y-1">
            {LIFECYCLE.map((s, i) => (
              <li key={s.status} className="flex items-start gap-4 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/10">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-semibold ring-1 ring-white/25">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-sm opacity-75">{s.hint}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex gap-6 border-t border-white/20 pt-6 text-sm">
            {[[Building2, 'Companies'], [GraduationCap, 'Universities'], [Users, 'Students']].map(([I, l]) => {
              const Icon = I as typeof Users;
              return <span key={l as string} className="inline-flex items-center gap-2 opacity-85"><Icon className="h-4 w-4" />{l as string}</span>;
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
