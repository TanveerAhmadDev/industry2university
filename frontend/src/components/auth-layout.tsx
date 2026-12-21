import { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Brand } from './brand';
import { LIFECYCLE } from '@/lib/utils';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_520px]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Brand />
        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12 animate-fade-up">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mb-6 mt-1 text-[13px] text-muted">{subtitle}</p>
          {children}
        </main>
        <p className="text-xs text-faint">Industry · University · Students, one shared workspace.</p>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-side-line bg-side text-side-ink lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgb(255_255_255/.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.04)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="relative max-w-sm">
          <p className="text-xs font-medium text-side-muted">How a project moves</p>
          <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight">Real company problems, solved by university teams.</h2>

          <ol className="mt-8 rounded-xl border border-side-line bg-white/[0.02]">
            {LIFECYCLE.map((s, i) => (
              <li key={s.status} className="flex items-start gap-3 border-b border-side-line px-4 py-3 last:border-0">
                <span className={i === LIFECYCLE.length - 1
                  ? 'mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-white'
                  : 'mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full border border-side-line text-[10px] font-semibold text-side-muted'}>
                  {i === LIFECYCLE.length - 1 ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{s.label}</p>
                  <p className="text-xs text-side-muted">{s.hint}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
