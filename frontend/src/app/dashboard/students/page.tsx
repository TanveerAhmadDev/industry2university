'use client';
import { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { ManagedStudent } from '@/lib/types';
import { Avatar, Card, EmptyState, ErrorState, Input, ListSkeleton, PageHeader, Skills } from '@/components/ui';

export default function StudentsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.get<ManagedStudent[]>('/students'), []);
  const [q, setQ] = useState('');

  const all = data || [];
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? all.filter((s) => [s.name, s.email, s.department, ...s.skills].join(' ').toLowerCase().includes(n)) : all;
  }, [all, q]);

  if (user?.role !== 'uni_admin') return null;

  return (
    <>
      <PageHeader
        title="Students"
        description={`Students who enrolled under your university. ${all.length} enrolled so far.`}
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:ml-auto md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, department, skill" className="pl-9" aria-label="Search students" />
        </div>
      </div>

      {loading ? <ListSkeleton /> : error ? <ErrorState message={error} retry={reload} /> : !rows.length ? (
        <EmptyState icon={Users} title={q ? 'No students match' : 'No students yet'}>
          {q ? 'Try another name or skill.' : 'Students pick your university when they register.'}
        </EmptyState>
      ) : (
        <Card className="overflow-hidden animate-fade-up">
          {rows.map((s) => (
            <div key={s.id} className="grid items-center gap-x-5 gap-y-2 border-b border-line px-4 py-2.5 last:border-0 md:grid-cols-[1fr_260px]">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={s.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted">{s.email}</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted">{s.department || 'No department'}</p>
                <Skills items={s.skills} max={3} />
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
