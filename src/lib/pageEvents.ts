// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Asking a page to open a room or a tab. Pages load lazily, so a request sent
// the moment the page is chosen can arrive before the page exists to hear it.
// A request waits here until the page takes it: at once if it is listening,
// or when it mounts.

const pending = new Map<string, unknown>();

/** Ask a page (now or once it mounts) to act on `name`, carrying `detail`. */
export function sendToPage(name: string, detail?: unknown): void {
  pending.set(name, detail);
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/**
 * Listen for `name` from inside a page's effect, taking a request that came
 * before the page mounted. Returns the cleanup for the effect.
 */
export function onPageRequest<T = unknown>(name: string, handle: (detail: T) => void): () => void {
  const listener = (e: Event) => {
    pending.delete(name);
    handle((e as CustomEvent<T>).detail);
  };
  window.addEventListener(name, listener);
  if (pending.has(name)) {
    const detail = pending.get(name) as T;
    pending.delete(name);
    handle(detail);
  }
  return () => window.removeEventListener(name, listener);
}
