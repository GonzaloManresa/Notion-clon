import type { Member, Page, PageMeta, SearchResult, Task } from "../types";

/**
 * Capa de datos. La app habla solo con esta interfaz, así se puede
 * correr en modo demo (localStorage) o contra Supabase sin tocar la UI.
 */
export interface DataSource {
  mode: "demo" | "supabase";

  // Sesión
  getCurrentUser(): Promise<Member | null>;
  signOut(): Promise<void>;
  listMembers(): Promise<Member[]>;

  // Páginas
  listPages(): Promise<PageMeta[]>;
  getPage(id: string): Promise<Page | null>;
  createPage(input: { parent_id: string | null; title?: string; icon?: string | null }): Promise<PageMeta>;
  updatePage(
    id: string,
    patch: Partial<Pick<Page, "title" | "icon" | "parent_id" | "position" | "content" | "content_text">>,
  ): Promise<void>;
  /** Borra la página y todas sus subpáginas. */
  deletePage(id: string): Promise<void>;

  // Favoritos (por usuario)
  listFavorites(): Promise<string[]>;
  setFavorite(pageId: string, fav: boolean): Promise<void>;

  // Tareas
  listTasks(): Promise<Task[]>;
  createTask(input: Partial<Omit<Task, "id" | "created_at">> & { title: string }): Promise<Task>;
  updateTask(id: string, patch: Partial<Omit<Task, "id" | "created_at">>): Promise<void>;
  deleteTask(id: string): Promise<void>;

  // Búsqueda
  search(q: string): Promise<SearchResult[]>;

  /** Avisa cuando otro miembro del equipo cambió algo. Devuelve unsubscribe. */
  subscribe(onChange: (table: "pages" | "tasks") => void): () => void;
}

export function makeSnippet(text: string, q: string, size = 80): string {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text.slice(0, size);
  const start = Math.max(0, i - 30);
  return (start > 0 ? "…" : "") + text.slice(start, start + size).trim() + "…";
}
