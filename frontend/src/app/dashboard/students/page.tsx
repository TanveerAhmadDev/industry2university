'use client';
import { useMemo, useState } from 'react';
import { CheckCheck, Search, ShieldCheck, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { ManagedStudent } from '@/lib/types';
import { useToast } from '@/components/toast';
import {
  Avatar, Button, Card, Chip, EmptyState, ErrorState, Input, ListSkeleton, PageHeader, Segmented, Skills,
} from '@/components/ui';

export default function StudentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get<ManagedStudent[]>('/students'), []);
  const [tab, setTab] = useState<'all' | 'pending' | 'verified'>('all');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<number | 'all' | null>(null);

  const all = data || [];
  const pending = all.filter((s) => !s.is_verified);
  const rows = useMemo(() => {
    const base = tab === 'pending' ? all.filter((s) => !s.is_verified) : tab === 'verified' ? all.filter((s) => s.is_verified) : all;
    const n = q.trim().toLowerCase();
    return n ? base.filter((s) => [s.name, s.email, s.department, ...s.skills].join(' ').toLowerCase().includes(n)) : base;
  }, [all, tab, q]);

  if (user?.role !== 'uni_admin') return null;

  async function toggle(s: ManagedStudent) {
    setBusyId(s.id);
    try {
      await api.patch(`/students/${s.id}/verify`, { is_verified: !s.is_verified });
      toast.success(s.is_verified ? `${s.name} is no longer verified` : `${s.name} verified`);
      await reload();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not update student'); }
    finally { setBusyId(null); }
  }

  async function verifyAll() {
    setBusyId('all');
    try {
      for (const s of pending) await api.patch(`/students/${s.id}/verify`, { is_verified: true });
      toast.success(`${pending.length} student${pending.length === 1 ? '' : 's'} verified`);
      await reload();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not verify everyone'); await reload(); }
    finally { setBusyId(null); }
  }

  return (
    <>
      <PageHeader
        title="Students"
        description="Students who enrolled under your university. Only verified students can show interest in problems."
        action={pending.length > 1 ? <Button icon={CheckCheck} loading={busyId === 'all'} onClick={verifyAll}>Verify all {pending.length}</Button> : undefined}
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <Segmented value={tab} onChange={setTab} options={[
          { key: 'all', label: 'All', count: all.length },
          { key: 'pending', label: 'Awaiting verification', count: pending.length },
          { key: 'verified', label: 'Verified', count: all.length - pending.length },
        ]} />
        <div className="relative md:ml-auto md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, department, skill" className="pl-9" aria-label="Search students" />
        </div>
      </div>

      {loading ? <ListSkeleton /> : error ? <ErrorState message={error} retry={reload} /> : !rows.length ? (
        <EmptyState icon={tab === 'pending' ? ShieldCheck : Users}
          title={q ? 'No students match' : tab === 'pending' ? 'Everyone is verified' : 'No students yet'}>
          {q ? 'Try another name or skill.' : tab === 'pending' ? 'New sign-ups will appear here for you to review.' : 'Students pick your university when they register.'}
        </EmptyState>
      ) : (
        <Card className="overflow-hidden animate-fade-up">
          {rows.map((s) => (
            <div key={s.id} className="grid items-center gap-x-6 gap-y-3 border-b border-line px-5 py-4 last:border-0 md:grid-cols-[1fr_220px_110px_110px]">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={s.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-[13px] text-muted">{s.email}</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[13px] text-muted">{s.department || 'No department'}</p>
                <Skills items={s.skills} max={3} />
              </div>
              <div>{s.is_verified ? <Chip tone="accent"><ShieldCheck className="h-3 w-3" />Verified</Chip> : <Chip tone="warn">Awaiting</Chip>}</div>
              <div className="md:text-right">
                <Button size="sm" variant={s.is_verified ? 'ghost' : 'primary'} loading={busyId === s.id} disabled={busyId === 'all'} onClick={() => toggle(s)}>
                  {s.is_verified ? 'Revoke' : 'Verify'}
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
