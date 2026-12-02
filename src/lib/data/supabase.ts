import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Member, Page, PageMeta, SearchResult, Task } from "../types";
import { makeSnippet, type DataSource } from "./index";

const PAGE_META = "id,parent_id,title,icon,position,updated_at,updated_by";

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return client;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/** Escapa caracteres que rompen el filtro `or` de PostgREST. */
function likeTerm(q: string) {
  return q.replace(/[%_,()\\*]/g, " ").trim();
}

export function createSupabaseSource(): DataSource {
  const sb = getSupabase();

  const uid = async () => {
    const { data } = await sb.auth.getUser();
    return data.user?.id ?? null;
  };

  return {
    mode: "supabase",

    async getCurrentUser() {
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      const profile = await sb.from("profiles").select("id,name,email").eq("id", data.user.id).maybeSingle();
      return (
        (profile.data as Member | null) ?? {
          id: data.user.id,
          name: data.user.email?.split("@")[0] ?? "Yo",
          email: data.user.email ?? "",
        }
      );
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async listMembers() {
      return check(await sb.from("profiles").select("id,name,email").order("name")) as Member[];
    },

    async listPages() {
      return check(await sb.from("pages").select(PAGE_META).order("position")) as PageMeta[];
    },
    async getPage(id) {
      return check(await sb.from("pages").select("*").eq("id", id).maybeSingle()) as Page | null;
    },
    async createPage({ parent_id, title = "", icon = null }) {
      let q = sb.from("pages").select("position").order("position", { ascending: false }).limit(1);
      q = parent_id ? q.eq("parent_id", parent_id) : q.is("parent_id", null);
      const last = check(await q) as { position: number }[];
      const position = last.length ? last[0].position + 1 : 0;
      return check(
        await sb.from("pages").insert({ parent_id, title, icon, position }).select(PAGE_META).single(),
      ) as PageMeta;
    },
    async updatePage(id, patch) {
      check(await sb.from("pages").update(patch).eq("id", id));
    },
    async deletePage(id) {
      // Las subpáginas se borran por ON DELETE CASCADE.
      check(await sb.from("pages").delete().eq("id", id));
    },

    async listFavorites() {
      const rows = check(await sb.from("favorites").select("page_id")) as { page_id: string }[];
      return rows.map((r) => r.page_id);
    },
    async setFavorite(pageId, fav) {
      const user_id = await uid();
      if (!user_id) return;
      if (fav) check(await sb.from("favorites").upsert({ user_id, page_id: pageId }));
      else check(await sb.from("favorites").delete().eq("user_id", user_id).eq("page_id", pageId));
    },

    async listTasks() {
      return check(await sb.from("tasks").select("*").order("position")) as Task[];
    },
    async createTask(input) {
      const last = check(
        await sb.from("tasks").select("position").order("position", { ascending: false }).limit(1),
      ) as { position: number }[];
      const position = last.length ? last[0].position + 1 : 0;
      return check(await sb.from("tasks").insert({ position, ...input }).select("*").single()) as Task;
    },
    async updateTask(id, patch) {
      check(await sb.from("tasks").update(patch).eq("id", id));
    },
    async deleteTask(id) {
      check(await sb.from("tasks").delete().eq("id", id));
    },

    async search(q) {
      const term = likeTerm(q);
      if (!term) return [];
      const [pages, tasks] = await Promise.all([
        sb
          .from("pages")
          .select("id,title,icon,content_text")
          .or(`title.ilike.%${term}%,content_text.ilike.%${term}%`)
          .order("updated_at", { ascending: false })
          .limit(20),
        sb.from("tasks").select("id,title,status").ilike("title", `%${term}%`).limit(10),
      ]);
      const pageRows = check(pages) as { id: string; title: string; icon: string | null; content_text: string }[];
      const taskRows = check(tasks) as Pick<Task, "id" | "title" | "status">[];
      const lower = term.toLowerCase();
      return [
        ...pageRows.map<SearchResult>((p) => ({
          kind: "page",
          id: p.id,
          title: p.title,
          icon: p.icon,
          snippet: p.title.toLowerCase().includes(lower) ? "" : makeSnippet(p.content_text ?? "", term),
        })),
        ...taskRows.map<SearchResult>((t) => ({ kind: "task", ...t })),
      ];
    },

    subscribe(onChange) {
      const channel = sb
        .channel("espacio-cambios")
        .on("postgres_changes", { event: "*", schema: "public", table: "pages" }, () => onChange("pages"))
        .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => onChange("tasks"))
        .subscribe();
      return () => {
        sb.removeChannel(channel);
      };
    },
  };
}

export async function isMember(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc("is_member");
  if (error) return false;
  return Boolean(data);
}
