import { nanoid } from "nanoid";
import type { Member, Page, PageMeta, SearchResult, Task } from "../types";
import { makeSnippet, type DataSource } from "./index";

/**
 * Modo demo: todo vive en localStorage del navegador.
 * Sirve para probar la app sin configurar Supabase.
 */

type DB = {
  pages: Page[];
  tasks: Task[];
  favorites: string[];
};

const KEY = "espacio-demo-v1";
const now = () => new Date().toISOString();

const ME: Member = { id: "u-gonza", name: "Gonza", email: "gonza@mendodata.com" };
const MEMBERS: Member[] = [
  ME,
  { id: "u-juan", name: "Juan", email: "juan@mendodata.com" },
  { id: "u-mkt", name: "Marketing", email: "marketing@mendodata.com" },
];

function seed(): DB {
  const welcome = "p-welcome";
  const clientes = "p-clientes";
  const t = now();
  const pages: Page[] = [
    {
      id: welcome,
      parent_id: null,
      title: "Bienvenida",
      icon: "👋",
      position: 0,
      updated_at: t,
      updated_by: ME.id,
      content: [
        { type: "paragraph", content: "Este es el espacio del equipo. Todo lo que escribís se guarda solo." },
        { type: "heading", props: { level: 2 }, content: "Atajos" },
        { type: "bulletListItem", content: "Escribí / para insertar títulos, listas, to-dos, tablas o imágenes" },
        { type: "bulletListItem", content: "⌘K (o Ctrl+K) para buscar cualquier página o tarea" },
        { type: "bulletListItem", content: "Arrastrá los bloques desde el ⋮⋮ de la izquierda para reordenar" },
        { type: "heading", props: { level: 2 }, content: "Para arrancar" },
        { type: "checkListItem", props: { checked: true }, content: "Abrir el espacio" },
        { type: "checkListItem", content: "Crear la primera página del equipo" },
        { type: "checkListItem", content: "Cargar las tareas de la semana" },
      ],
      content_text: "",
    },
    {
      id: clientes,
      parent_id: null,
      title: "Clientes",
      icon: "🤝",
      position: 1,
      updated_at: t,
      updated_by: ME.id,
      content: [{ type: "paragraph", content: "Una subpágina por cliente: contexto, contactos y acuerdos." }],
      content_text: "",
    },
    {
      id: "p-vab",
      parent_id: clientes,
      title: "VAB Climatización",
      icon: "❄️",
      position: 0,
      updated_at: t,
      updated_by: ME.id,
      content: [
        { type: "heading", props: { level: 2 }, content: "Contexto" },
        { type: "paragraph", content: "Sistema de órdenes de trabajo para técnicos." },
      ],
      content_text: "Contexto Sistema de órdenes de trabajo para técnicos.",
    },
    {
      id: "p-proc",
      parent_id: null,
      title: "Procesos internos",
      icon: "⚙️",
      position: 2,
      updated_at: t,
      updated_by: ME.id,
      content: [{ type: "paragraph", content: "Cómo trabajamos: onboarding de clientes, entregas y mantenimiento." }],
      content_text: "Cómo trabajamos: onboarding de clientes, entregas y mantenimiento.",
    },
  ];
  pages[0].content_text = "Este es el espacio del equipo. Atajos Para arrancar";
  pages[1].content_text = "Una subpágina por cliente: contexto, contactos y acuerdos.";

  const tasks: Task[] = [
    { id: nanoid(), title: "Enviar propuesta a Big Media", status: "doing", assignee_id: ME.id, due_date: offset(1), page_id: null, position: 0, created_at: t },
    { id: nanoid(), title: "Demo de órdenes de trabajo a VAB", status: "todo", assignee_id: "u-juan", due_date: offset(3), page_id: "p-vab", position: 1, created_at: t },
    { id: nanoid(), title: "Calendario de contenido de diciembre", status: "todo", assignee_id: "u-mkt", due_date: offset(5), page_id: null, position: 2, created_at: t },
    { id: nanoid(), title: "Cerrar mantenimiento de Luis Madrigal", status: "done", assignee_id: ME.id, due_date: offset(-2), page_id: null, position: 3, created_at: t },
  ];
  return { pages, tasks, favorites: [welcome] };
}

function offset(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function load(): DB {
  if (typeof window === "undefined") return seed();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch {
    /* ignore */
  }
  const db = seed();
  save(db);
  return db;
}

function save(db: DB) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage lleno o bloqueado */
  }
}

const meta = (p: Page): PageMeta => ({
  id: p.id,
  parent_id: p.parent_id,
  title: p.title,
  icon: p.icon,
  position: p.position,
  updated_at: p.updated_at,
  updated_by: p.updated_by,
});

export function createLocalSource(): DataSource {
  let db = load();
  const commit = () => save(db);

  const descendants = (id: string): string[] => {
    const kids = db.pages.filter((p) => p.parent_id === id).map((p) => p.id);
    return kids.flatMap((k) => [k, ...descendants(k)]);
  };

  return {
    mode: "demo",
    async getCurrentUser() {
      return ME;
    },
    async signOut() {
      window.localStorage.removeItem(KEY);
      db = load();
    },
    async listMembers() {
      return MEMBERS;
    },

    async listPages() {
      return db.pages.map(meta);
    },
    async getPage(id) {
      return db.pages.find((p) => p.id === id) ?? null;
    },
    async createPage({ parent_id, title = "", icon = null }) {
      const siblings = db.pages.filter((p) => p.parent_id === parent_id);
      const page: Page = {
        id: nanoid(),
        parent_id,
        title,
        icon,
        position: siblings.length ? Math.max(...siblings.map((s) => s.position)) + 1 : 0,
        updated_at: now(),
        updated_by: ME.id,
        content: null,
        content_text: "",
      };
      db.pages.push(page);
      commit();
      return meta(page);
    },
    async updatePage(id, patch) {
      db.pages = db.pages.map((p) => (p.id === id ? { ...p, ...patch, updated_at: now(), updated_by: ME.id } : p));
      commit();
    },
    async deletePage(id) {
      const ids = new Set([id, ...descendants(id)]);
      db.pages = db.pages.filter((p) => !ids.has(p.id));
      db.favorites = db.favorites.filter((f) => !ids.has(f));
      db.tasks = db.tasks.map((t) => (t.page_id && ids.has(t.page_id) ? { ...t, page_id: null } : t));
      commit();
    },

    async listFavorites() {
      return db.favorites;
    },
    async setFavorite(pageId, fav) {
      db.favorites = fav ? [...new Set([...db.favorites, pageId])] : db.favorites.filter((f) => f !== pageId);
      commit();
    },

    async listTasks() {
      return db.tasks;
    },
    async createTask(input) {
      const task: Task = {
        id: nanoid(),
        status: "todo",
        assignee_id: null,
        due_date: null,
        page_id: null,
        position: db.tasks.length ? Math.max(...db.tasks.map((t) => t.position)) + 1 : 0,
        created_at: now(),
        ...input,
      };
      db.tasks.push(task);
      commit();
      return task;
    },
    async updateTask(id, patch) {
      db.tasks = db.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
      commit();
    },
    async deleteTask(id) {
      db.tasks = db.tasks.filter((t) => t.id !== id);
      commit();
    },

    async search(q) {
      const needle = q.trim().toLowerCase();
      if (!needle) return [];
      const pages: SearchResult[] = db.pages
        .filter((p) => p.title.toLowerCase().includes(needle) || p.content_text.toLowerCase().includes(needle))
        .slice(0, 20)
        .map((p) => ({
          kind: "page",
          id: p.id,
          title: p.title,
          icon: p.icon,
          snippet: p.title.toLowerCase().includes(needle) ? "" : makeSnippet(p.content_text, needle),
        }));
      const tasks: SearchResult[] = db.tasks
        .filter((t) => t.title.toLowerCase().includes(needle))
        .slice(0, 10)
        .map((t) => ({ kind: "task", id: t.id, title: t.title, status: t.status }));
      return [...pages, ...tasks];
    },

    subscribe(onChange) {
      // Sincroniza entre pestañas del mismo navegador.
      const handler = (e: StorageEvent) => {
        if (e.key !== KEY) return;
        db = load();
        onChange("pages");
        onChange("tasks");
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
  };
}
