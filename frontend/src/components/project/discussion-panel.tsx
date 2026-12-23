'use client';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link2, MessageSquare, SendHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/hooks';
import type { CommentItem, FileItem, Project } from '@/lib/types';
import { cn, fmtDateTime, ROLE_LABEL, timeAgo } from '@/lib/utils';
import { useToast } from '../toast';
import { AttachmentPicker, Draft, FileList, sendDrafts } from './attachments';
import { Avatar, Button, Segmented, Skeleton, Textarea } from '../ui';

export function DiscussionPanel({ project }: { project: Project }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<'discussion' | 'files'>('discussion');
  const comments = useAsync(() => api.get<CommentItem[]>(`/projects/${project.id}/comments`), [project.id]);
  const files = useAsync(() => api.get<FileItem[]>(`/projects/${project.id}/files`), [project.id]);
  const [body, setBody] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const shared = (files.data || []).filter((f) => !f.is_brief); // brief attachments have their own section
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

  async function share() {
    setBusy(true);
    const { failed, reason } = await sendDrafts(project.id, drafts, false);
    setDrafts(failed);
    if (failed.length) toast.error(reason); else toast.success('Shared with the project');
    await files.reload();
    setBusy(false);
  }

  return (
    <section className="rounded-xl border border-line bg-surface animate-fade-up">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="h-4 w-4 text-muted" />
          Collaboration
        </h2>
        <Segmented value={tab} onChange={setTab} options={[
          { key: 'discussion', label: 'Discussion', count: comments.data?.length },
          { key: 'files', label: 'Files', count: files.data ? shared.length : undefined },
        ]} />
      </header>

      <div className="p-4">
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
                        <p className={cn('mt-1 inline-block whitespace-pre-line rounded-xl px-3 py-1.5 text-left text-[13px]',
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
            {files.loading ? <Skeleton className="h-16 w-full" /> : !shared.length ? (
              <div className="py-6 text-center">
                <Link2 className="mx-auto h-8 w-8 text-faint" />
                <p className="mt-2 text-sm text-muted">No files yet. Share deliverables such as a report, a repository or a shared folder.</p>
              </div>
            ) : (
              <FileList files={shared} />
            )}
            {!locked && (
              <div className="space-y-3 border-t border-line pt-4">
                <AttachmentPicker value={drafts} onChange={setDrafts} disabled={busy} />
                {drafts.length > 0 && <Button loading={busy} onClick={share}>Share {drafts.length === 1 ? 'it' : `all ${drafts.length}`}</Button>}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
