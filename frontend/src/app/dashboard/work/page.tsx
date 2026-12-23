'use client';
import { FolderKanban } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { Project } from '@/lib/types';
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from '@/components/ui';
import { ProjectTable } from '@/components/project-table';

export default function WorkPage() {
  const { user } = useAuth();
  const admin = user?.role === 'uni_admin';
  const { data, loading, error, reload } = useAsync(
    () => api.get<Project[]>(`/projects?scope=${admin ? 'awarded' : 'assigned'}`), [admin]);

  return (
    <>
      <PageHeader
        title={admin ? 'Awarded projects' : 'My projects'}
        description={admin
          ? 'Projects the industry has awarded to your university. Assign students and keep an eye on milestones.'
          : 'Projects you’ve been assigned to. Open one to update milestones and talk with the team.'}
      />
      {loading ? <ListSkeleton rows={3} /> : error ? <ErrorState message={error} retry={reload} /> : (
        <ProjectTable
          projects={data || []}
          view="grid"
          progress
          empty={
            <EmptyState icon={FolderKanban} title={admin ? 'No awarded projects yet' : 'You aren’t assigned to a project yet'}>
              {admin
                ? 'When a company awards a problem to your university, it shows up here ready for you to assign students.'
                : 'Once your university assigns you to a project, you’ll find it here.'}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
