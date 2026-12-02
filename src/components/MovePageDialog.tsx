"use client";

import { useMemo, useState } from "react";
import { FileText, CornerLeftUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { descendantIds, pathLabel } from "@/lib/tree";
import { Modal } from "./ui";

export function MovePageDialog({ pageId, onClose }: { pageId: string | null; onClose: () => void }) {
  const store = useStore();
  const [q, setQ] = useState("");

  const options = useMemo(() => {
    if (!pageId) return [];
    const blocked = new Set([pageId, ...descendantIds(store.pages, pageId)]);
    return store.pages
      .filter((p) => !blocked.has(p.id))
      .map((p) => ({ ...p, path: pathLabel(store.pageById, p.id) }))
      .filter((p) => p.path.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [pageId, store.pages, store.pageById, q]);

  const move = async (parent: string | null) => {
    if (!pageId) return;
    const siblings = store.childrenOf(parent);
    const position = siblings.length ? Math.max(...siblings.map((s) => s.position)) + 1 : 0;
    await store.savePageMeta(pageId, { parent_id: parent, position });
    setQ("");
    onClose();
  };

  const current = pageId ? store.pageById.get(pageId) : null;

  return (
    <Modal open={Boolean(pageId)} onClose={onClose}>
      <div className="border-b border-line px-4 py-3">
        <div className="label mb-1">Mover “{current?.title || "Sin título"}” a</div>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar página…"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
        />
      </div>
      <div className="max-h-[50vh] overflow-y-auto p-1">
        {current?.parent_id && (
          <button
            onClick={() => move(null)}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13.5px] hover:bg-hover"
          >
            <CornerLeftUp size={15} className="text-muted" /> Nivel principal (sin página padre)
          </button>
        )}
        {options.map((p) => (
          <button
            key={p.id}
            onClick={() => move(p.id)}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13.5px] hover:bg-hover"
          >
            <span className="w-5 text-center">{p.icon ?? <FileText size={15} className="mx-auto text-faint" />}</span>
            <span className="truncate">{p.path}</span>
          </button>
        ))}
        {!options.length && <div className="px-3 py-6 text-center text-[13px] text-faint">No hay resultados</div>}
      </div>
    </Modal>
  );
}
