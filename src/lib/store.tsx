"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getSource } from "./data/source";
import type { Member, PageMeta, Task } from "./types";

type Store = {
  ready: boolean;
  user: Member | null;
  members: Member[];
  pages: PageMeta[];
  tasks: Task[];
  favorites: string[];
  recents: string[];
  pageById: Map<string, PageMeta>;
  childrenOf: (id: string | null) => PageMeta[];

  createPage: (parent_id: string | null, title?: string) => Promise<PageMeta>;
  patchPageMeta: (id: string, patch: Partial<PageMeta>) => void;
  savePageMeta: (id: string, patch: Partial<Pick<PageMeta, "title" | "icon" | "parent_id" | "position">>) => Promise<void>;
  deletePage: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  touchRecent: (id: string) => void;

  createTask: (input: Partial<Task> & { title: string }) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  signOut: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
const RECENTS_KEY = "espacio-recents";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const src = getSource();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<Member | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [pages, setPages] = useState<PageMeta[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  const reloadPages = useCallback(async () => setPages(await src.listPages()), [src]);
  const reloadTasks = useCallback(async () => setTasks(await src.listTasks()), [src]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [u, m, p, t, f] = await Promise.all([
        src.getCurrentUser(),
        src.listMembers(),
        src.listPages(),
        src.listTasks(),
        src.listFavorites(),
      ]);
      if (!alive) return;
      setUser(u);
      setMembers(m);
      setPages(p);
      setTasks(t);
      setFavorites(f);
      try {
        setRecents(JSON.parse(localStorage.getItem(RECENTS_KEY) ?? "[]"));
      } catch {
        /* ignore */
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [src]);

  // Cambios de otros miembros (realtime). Se agrupan para no recargar de más.
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    return src.subscribe((table) => {
      clearTimeout(timers.current[table]);
      timers.current[table] = setTimeout(() => {
        if (table === "pages") reloadPages();
        else reloadTasks();
      }, 400);
    });
  }, [src, reloadPages, reloadTasks]);

  const pageById = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);
  const childrenOf = useCallback(
    (id: string | null) => pages.filter((p) => p.parent_id === id).sort((a, b) => a.position - b.position),
    [pages],
  );

  const value: Store = {
    ready,
    user,
    members,
    pages,
    tasks,
    favorites,
    recents: recents.filter((id) => pageById.has(id)),
    pageById,
    childrenOf,

    async createPage(parent_id, title = "") {
      const page = await src.createPage({ parent_id, title });
      setPages((ps) => [...ps, page]);
      return page;
    },
    patchPageMeta(id, patch) {
      setPages((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    async savePageMeta(id, patch) {
      setPages((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      await src.updatePage(id, patch);
    },
    async deletePage(id) {
      const doomed = new Set<string>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const p of pages) {
          if (p.parent_id && doomed.has(p.parent_id) && !doomed.has(p.id)) {
            doomed.add(p.id);
            grew = true;
          }
        }
      }
      setPages((ps) => ps.filter((p) => !doomed.has(p.id)));
      setFavorites((fs) => fs.filter((f) => !doomed.has(f)));
      await src.deletePage(id);
    },
    async toggleFavorite(id) {
      const fav = !favorites.includes(id);
      setFavorites((fs) => (fav ? [...fs, id] : fs.filter((f) => f !== id)));
      await src.setFavorite(id, fav);
    },
    touchRecent(id) {
      setRecents((rs) => {
        const next = [id, ...rs.filter((r) => r !== id)].slice(0, 12);
        try {
          localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },

    async createTask(input) {
      const task = await src.createTask(input);
      setTasks((ts) => [...ts, task]);
      return task;
    },
    async updateTask(id, patch) {
      setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      await src.updateTask(id, patch);
    },
    async deleteTask(id) {
      setTasks((ts) => ts.filter((t) => t.id !== id));
      await src.deleteTask(id);
    },

    async signOut() {
      await src.signOut();
      window.location.href = src.mode === "supabase" ? "/login" : "/";
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuera de StoreProvider");
  return s;
}

/** Cadena de ancestros (para breadcrumbs). */
export function useBreadcrumbs(id: string) {
  const { pageById } = useStore();
  const out: PageMeta[] = [];
  let cur = pageById.get(id);
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parent_id ? pageById.get(cur.parent_id) : undefined;
  }
  return out;
}
