'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight, Heart, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { InterestStatus, MyInterest } from '@/lib/types';
import { timeAgo } from '@/lib/utils';
import { Button, Card, Chip, EmptyState, ErrorState, INTEREST_CHIP, ListSkeleton, PageHeader, Segmented, StatusBadge } from '@/components/ui';

export default function InterestsPage() {
  const { data, loading, error, reload } = useAsync(() => api.get<MyInterest[]>('/interests/mine'), []);
  const [filter, setFilter] = useState<'all' | InterestStatus>('all');
  const items = data || [];
  const count = (s: InterestStatus) => items.filter((i) => i.status === s).length;
  const rows = filter === 'all' ? items : items.filter((i) => i.status === filter);

  return (
    <>
      <PageHeader title="My interests" description="Problems you’ve shown interest in, and what your university admin decided." />
      {loading ? <ListSkeleton rows={3} /> : error ? <ErrorState message={error} retry={reload} /> : !items.length ? (
        <EmptyState icon={Heart} title="You haven’t shown interest in anything yet"
          action={<Link href="/dashboard"><Button icon={Search}>Browse open problems</Button></Link>}>
          Pick a problem that matches your skills and send a short note to your university.
        </EmptyState>
      ) : (
        <>
          <Segmented className="mb-5" value={filter} onChange={setFilter} options={[
            { key: 'all', label: 'All', count: items.length },
            { key: 'pending', label: 'Pending', count: count('pending') },
            { key: 'shortlisted', label: 'Shortlisted', count: count('shortlisted') },
            { key: 'rejected', label: 'Not selected', count: count('rejected') },
          ]} />
          {!rows.length ? (
            <EmptyState title="Nothing here">No interests with this status.</EmptyState>
          ) : (
            <Card className="overflow-hidden animate-fade-up">
              {rows.map((i) => {
                const c = INTEREST_CHIP[i.status];
                return (
                  <Link key={i.id} href={`/dashboard/projects/${i.project_id}`}
                    className="group grid items-center gap-x-5 gap-y-2 border-b border-line px-4 py-2.5 transition-colors last:border-0 hover:bg-subtle md:grid-cols-[1fr_130px_140px_90px_16px]">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line bg-subtle text-muted"><Heart className="h-3.5 w-3.5" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium group-hover:text-accent">{i.title}</p>
                        {i.message && <p className="mt-0.5 truncate text-[13px] text-muted">“{i.message}”</p>}
                      </div>
                    </div>
                    <div><Chip tone={c.tone}>{c.label}</Chip></div>
                    <div><StatusBadge status={i.project_status} size="sm" /></div>
                    <div className="text-[13px] tabular-nums text-muted">{timeAgo(i.created_at)}</div>
                    <ChevronRight className="hidden h-4 w-4 text-faint md:block" />
                  </Link>
                );
              })}
            </Card>
          )}
        </>
      )}
    </>
  );
}
