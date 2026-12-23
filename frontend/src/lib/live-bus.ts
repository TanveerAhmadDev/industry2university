/** What the server sends when something changes. It carries no project data: views refetch. */
export interface LiveEvent {
  type: 'project' | 'interest' | 'application' | 'milestone' | 'comment' | 'file' | 'student';
  projectId?: number;
  actorId?: number;
  message?: string;
}

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

export function onDataChanged(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Ask every mounted view to refetch. Bursts (such as several uploads) become one refetch. */
export function dataChanged() {
  if (timer) return;
  timer = setTimeout(() => { timer = null; listeners.forEach((fn) => fn()); }, 200);
}
