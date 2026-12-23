'use client';
import { DragEvent, useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Link2, Paperclip, Upload, X } from 'lucide-react';
import { api, fileLink } from '@/lib/api';
import { useAsync } from '@/lib/hooks';
import type { FileItem, Project } from '@/lib/types';
import { cn, fileSize, timeAgo } from '@/lib/utils';
import { useToast } from '../toast';
import { Button, Input } from '../ui';

// Keep in step with backend/src/controllers/files.js
const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.csv', '.txt', '.md', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.zip'];
const MAX_ITEMS = 10;

export type Draft = { id: string; name: string; file?: File; url?: string };

/** Sends drafts one by one and returns those that failed, so the caller can offer a retry. */
export async function sendDrafts(projectId: number, drafts: Draft[], brief: boolean) {
  const failed: Draft[] = [];
  let reason = '';
  for (const d of drafts) {
    try {
      if (d.file) await api.upload(`/projects/${projectId}/files/upload?name=${encodeURIComponent(d.name)}${brief ? '&brief=1' : ''}`, d.file);
      else await api.post(`/projects/${projectId}/files`, { file_name: d.name, file_url: d.url, is_brief: brief });
    } catch (e) {
      failed.push(d);
      reason = e instanceof Error ? e.message : 'Upload failed';
    }
  }
  return { failed, reason };
}

/** Collects files and links before they are sent. */
export function AttachmentPicker({ value, onChange, disabled }: { value: Draft[]; onChange: (next: Draft[]) => void; disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list || disabled) return;
    const next = [...value];
    const problems: string[] = [];
    for (const file of Array.from(list)) {
      if (!TYPES.some((t) => file.name.toLowerCase().endsWith(t))) problems.push(`${file.name}: this file type can’t be uploaded`);
      else if (file.size > MAX_BYTES) problems.push(`${file.name}: larger than 4 MB. Share a link to it instead`);
      else if (!file.size) problems.push(`${file.name}: the file is empty`);
      else if (next.length >= MAX_ITEMS) problems.push(`${file.name}: ${MAX_ITEMS} attachments at most`);
      else next.push({ id: crypto.randomUUID(), name: file.name, file });
    }
    setError(problems.join('. '));
    onChange(next);
  }

  function addLink() {
    const u = url.trim();
    if (!/^https?:\/\/\S+$/i.test(u)) { setError('Links must start with http:// or https://'); return; }
    if (value.length >= MAX_ITEMS) { setError(`${MAX_ITEMS} attachments at most`); return; }
    onChange([...value, { id: crypto.randomUUID(), name: name.trim() || u.replace(/^https?:\/\//i, '').slice(0, 80), url: u }]);
    setUrl(''); setName(''); setError('');
  }

  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); };

  return (
    <div className="space-y-3">
      <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}
        className={cn('flex w-full flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-5 text-center transition-colors disabled:opacity-50',
          over ? 'border-accent bg-accent/[0.06]' : 'border-line hover:border-faint hover:bg-subtle')}>
        <Upload className="h-4 w-4 text-muted" />
        <span className="text-[13px] font-medium">Choose files or drop them here</span>
        <span className="text-xs text-muted">Documents, images, spreadsheets or zip · up to 4 MB each</span>
      </button>
      <input ref={inputRef} type="file" multiple hidden accept={TYPES.join(',')} aria-label="Choose files"
        onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />

      {/* Not a <form>: this sits inside the post form. Enter adds the link instead of posting. */}
      <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_auto]"
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); addLink(); } }}>
        <Input type="url" value={url} disabled={disabled} onChange={(e) => setUrl(e.target.value)} placeholder="https://… link" aria-label="Link address" />
        <Input value={name} disabled={disabled} onChange={(e) => setName(e.target.value)} placeholder="Name (optional)" aria-label="Link name" />
        <Button type="button" variant="secondary" icon={Link2} className="h-9" disabled={disabled || !url.trim()} onClick={addLink}>Add link</Button>
      </div>

      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}

      {value.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {value.map((d) => (
            <li key={d.id} className="flex items-center gap-2.5 px-3 py-2 text-[13px]">
              {d.file ? <FileText className="h-4 w-4 shrink-0 text-muted" /> : <Link2 className="h-4 w-4 shrink-0 text-muted" />}
              <span className="min-w-0 flex-1 truncate" dir="auto">{d.name}</span>
              <span className="shrink-0 text-xs text-faint">{d.file ? fileSize(d.file.size) : 'Link'}</span>
              <button type="button" disabled={disabled} onClick={() => onChange(value.filter((x) => x.id !== d.id))} aria-label={`Remove ${d.name}`}
                className="rounded p-1 text-faint hover:text-ink disabled:opacity-50"><X className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const itemStyle = 'group flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left transition-colors hover:border-faint hover:bg-subtle';

export function FileList({ files }: { files: FileItem[] }) {
  const toast = useToast();

  async function download(f: FileItem) {
    try { window.location.assign(await fileLink(f.id)); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not open that file'); }
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {files.map((f) => {
        const inner = (I: typeof Download, detail: string) => (
          <>
            {f.file_url ? <Link2 className="h-4 w-4 shrink-0 text-muted" /> : <FileText className="h-4 w-4 shrink-0 text-muted" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium group-hover:text-accent" dir="auto">{f.file_name}</span>
              <span className="block truncate text-xs text-muted">{detail} · {f.uploaded_by_name} · {timeAgo(f.created_at)}</span>
            </span>
            <I className="h-3.5 w-3.5 shrink-0 text-faint" />
          </>
        );
        return (
          <li key={f.id} className="min-w-0">
            {f.file_url
              ? <a href={f.file_url} target="_blank" rel="noopener noreferrer" className={itemStyle}>{inner(ExternalLink, 'Link')}</a>
              : <button type="button" onClick={() => download(f)} className={itemStyle}>{inner(Download, fileSize(f.size_bytes || 0))}</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** Files and links the company attached to the problem. The owner can add more until it closes. */
export function BriefAttachments({ project }: { project: Project }) {
  const toast = useToast();
  const { data, reload } = useAsync(() => api.get<FileItem[]>(`/projects/${project.id}/files`), [project.id]);
  const [adding, setAdding] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const files = (data || []).filter((f) => f.is_brief);
  const canAdd = project.relation === 'owner' && !['completed', 'cancelled'].includes(project.status);

  async function save() {
    setBusy(true);
    const { failed, reason } = await sendDrafts(project.id, drafts, true);
    setDrafts(failed);
    if (failed.length) toast.error(reason); else setAdding(false);
    await reload();
    setBusy(false);
  }

  if (!files.length && !canAdd) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Paperclip className="h-4 w-4 text-muted" />Attachments</h2>
        {canAdd && !adding && <Button size="sm" variant="ghost" icon={Upload} onClick={() => setAdding(true)}>Add</Button>}
      </div>
      {files.length > 0 ? <FileList files={files} /> : !adding && <p className="text-[13px] text-muted">No files or links yet.</p>}
      {adding && (
        <div className="space-y-3">
          <AttachmentPicker value={drafts} onChange={setDrafts} disabled={busy} />
          <div className="flex gap-2">
            <Button size="sm" loading={busy} disabled={!drafts.length} onClick={save}>Save attachments</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => { setAdding(false); setDrafts([]); }}>Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}
