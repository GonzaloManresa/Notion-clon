import type { PageMeta } from "./types";

export function descendantIds(pages: PageMeta[], id: string): string[] {
  const kids = pages.filter((p) => p.parent_id === id).map((p) => p.id);
  return kids.flatMap((k) => [k, ...descendantIds(pages, k)]);
}

/** Ruta legible "Padre / Hijo" para mostrar en buscadores y selectores. */
export function pathLabel(byId: Map<string, PageMeta>, id: string): string {
  const parts: string[] = [];
  let cur = byId.get(id);
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    parts.unshift(cur.title || "Sin título");
    cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
  }
  return parts.join(" / ");
}
