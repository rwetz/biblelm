// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Library's state: which works are installed (Settings, Library) and
// where you are reading (the Library page). Kept in localStorage under its
// own key, apart from the study preferences (store/study.ts).

import { create } from "zustand";
import { fetchWork, type Work } from "@/lib/works";

/** Where the Library page is: a work open at a part and section, or the shelves (work null). */
export interface WorksPlace {
  work: string | null;
  part: number;
  section: number;
  /** The confessions side by side on a topic (src/lib/articles.ts), when no work is open. */
  compare?: string;
}

interface WorksState {
  /** Installed works, by id, in the order installed. */
  installed: string[];
  place: WorksPlace;
  /** Installs under way: the share of each work's bytes fetched. */
  busy: Record<string, number>;
  /** The last install that failed, and why. */
  failed: { id: string; message: string } | null;
  install: (w: Work) => Promise<boolean>;
  remove: (id: string) => void;
  open: (place: WorksPlace) => void;
}

const KEY = "biblelm:works";

function load(): Pick<WorksState, "installed" | "place"> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      installed: Array.isArray(saved.installed) ? saved.installed.filter((x: unknown) => typeof x === "string") : [],
      place: { work: null, part: 0, section: 0, ...(saved.place ?? {}) },
    };
  } catch {
    return { installed: [], place: { work: null, part: 0, section: 0 } };
  }
}

function save({ installed, place }: WorksState) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ installed, place }));
  } catch {
    // Storage blocked: the Library just won't remember.
  }
}

export const useWorks = create<WorksState>((set, get) => ({
  ...load(),
  busy: {},
  failed: null,
  install: async (w) => {
    if (get().installed.includes(w.id) || w.id in get().busy) return true;
    set({ busy: { ...get().busy, [w.id]: 0 }, failed: null });
    try {
      await fetchWork(w, (frac) => set({ busy: { ...get().busy, [w.id]: frac } }));
      set({ installed: [...get().installed, w.id] });
      save(get());
      return true;
    } catch (e) {
      set({ failed: { id: w.id, message: (e as Error).message } });
      return false;
    } finally {
      const { [w.id]: _, ...rest } = get().busy;
      set({ busy: rest });
    }
  },
  remove: (id) => {
    const place = get().place.work === id ? { work: null, part: 0, section: 0 } : get().place;
    set({ installed: get().installed.filter((x) => x !== id), place });
    save(get());
  },
  open: (place) => {
    set({ place });
    save(get());
  },
}));
