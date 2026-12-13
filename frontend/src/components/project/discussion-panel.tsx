'use client';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Link2, MessageSquare, SendHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { CommentItem, FileItem, Project } from '@/lib/types';
import { cn, fmtDateTime, ROLE_LABEL, timeAgo } from '@/lib/utils';
import { useToast } from '../toast';
import { Avatar, Button, Input, Segmented, Skeleton, Textarea } from '../ui';

export function DiscussionPanel({ project }: { project: Project }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<'discussion' | 'files'>('discussion');
  const comments = useAsync(() => api.get<CommentItem[]>(`/projects/${project.id}/comments`), [project.id]);
  const files = useAsync(() => api.get<FileItem[]>(`/projects/${project.id}/files`), [project.id]);
  const [body, setBody] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = project.status === 'cancelled';
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [comments.data?.length]);

  async function post(e?: FormEvent) {
    e?.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try { await api.post(`/projects/${project.id}/comments`, { body }); setBody(''); await comments.reload(); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Could not post'); }
    finally { setBusy(false); }
  }

  // Enter sends, Shift+Enter adds a new line
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); post(); }
  };

  async function addFile(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/projects/${project.id}/files`, { file_name: fileName, file_url: fileUrl });
      setFileName(''); setFileUrl(''); await files.reload();
      toast.success('Link added');
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not add file'); }
    finally { setBusy(false); }
  }

  return (
    <section className="rounded-xl border border-line bg-surface shadow-card animate-fade-up">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-soft text-accent-dark"><MessageSquare className="h-4 w-4" /></span>
          Collaboration
        </h2>
        <Segmented value={tab} onChange={setTab} options={[
          { key: 'discussion', label: 'Discussion', count: comments.data?.length },
          { key: 'files', label: 'Files', count: files.data?.length },
        ]} />
      </header>

      <div className="px-5 py-4">
        {tab === 'discussion' ? (
          <div className="space-y-4">
            {comments.loading ? <Skeleton className="h-16 w-full" /> : !comments.data?.length ? (
              <div className="py-6 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-faint" />
                <p className="mt-2 text-sm text-muted">No messages yet. Questions and updates posted here stay with the project.</p>
              </div>
            ) : (
              <ul className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
                {comments.data.map((c) => {
                  const mine = c.user_id === user?.id;
                  return (
                    <li key={c.id} className={cn('flex gap-3', mine && 'flex-row-reverse')}>
                      <Avatar name={c.name} size="sm" />
                      <div className={cn('max-w-[80%]', mine && 'text-right')}>
                        <p className="text-xs text-muted">
                          <span className="font-medium text-ink">{mine ? 'You' : c.name}</span> · {ROLE_LABEL[c.role]}
                          <span title={fmtDateTime(c.created_at)}> · {timeAgo(c.created_at)}</span>
                        </p>
                        <p className={cn('mt-1 inline-block whitespace-pre-line rounded-2xl px-3.5 py-2 text-left text-sm',
                          mine ? 'rounded-tr-md bg-accent text-accent-fg' : 'rounded-tl-md bg-ink/[0.05]')}>{c.body}</p>
                      </div>
                    </li>
                  );
                })}
                <div ref={endRef} />
              </ul>
            )}
            {!locked && (
              <form onSubmit={post} className="relative border-t border-line pt-4">
                <Textarea required rows={2} value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={onKey}
                  placeholder="Write a message…  (Enter to send, Shift+Enter for a new line)" aria-label="Message" className="pr-14" />
                <Button type="submit" size="sm" loading={busy} disabled={!body.trim()} icon={SendHorizontal}
                  className="absolute bottom-2.5 right-2.5 h-8 w-8 px-0" aria-label="Send message" />
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {files.loading ? <Skeleton className="h-16 w-full" /> : !files.data?.length ? (
              <div className="py-6 text-center">
                <Link2 className="mx-auto h-8 w-8 text-faint" />
                <p className="mt-2 text-sm text-muted">No files yet. Add links to deliverables such as a repository, a report or a shared folder.</p>
              </div>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {files.data.map((f) => (
                  <li key={f.id}>
                    <a href={f.file_url} target="_blank" rel="noopener noreferrer"
                      className="group flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition-colors hover:border-accent/30 hover:bg-subtle">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-info/10 text-info"><FileText className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium group-hover:text-accent-dark">{f.file_name}</span>
                        <span className="block truncate text-xs text-muted">{f.uploaded_by_name} · {timeAgo(f.created_at)}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-faint" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {!locked && (
              <form onSubmit={addFile} className="grid gap-2 border-t border-line pt-4 sm:grid-cols-[1fr_1.4fr_auto]">
                <Input required value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="Name, e.g. Final report" aria-label="File name" />
                <Input required type="url" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://…" aria-label="File link" />
                <Button type="submit" variant="secondary" loading={busy} icon={Link2}>Add link</Button>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
