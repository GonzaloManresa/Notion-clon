"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckSquare, Circle, CircleCheck, CircleDot, FileText, Plus, Search } from "lucide-react";
import { getSource } from "@/lib/data/source";
import { useStore } from "@/lib/store";
import { pathLabel } from "@/lib/tree";
import type { SearchResult, TaskStatus } from "@/lib/types";
import { Modal } from "./ui";

const STATUS_ICON: Record<TaskStatus, React.ReactNode> = {
  todo: <Circle size={15} className="text-faint" />,
  doing: <CircleDot size={15} className="text-accent" />,
  done: <CircleCheck size={15} className="text-emerald-600" />,
};

export function CommandMenu({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const store = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setQ("");
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        setResults(await getSource().search(term));
      } finally {
        setLoading(false);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const newPage = async () => {
    const p = await store.createPage(null, q.trim());
    go(`/p/${p.id}`);
  };

  const newTask = async () => {
    await store.createTask({ title: q.trim() || "Nueva tarea", assignee_id: store.user?.id ?? null });
    go("/tareas");
  };

  const recents = store.recents.slice(0, 6).map((id) => store.pageById.get(id)!).filter(Boolean);

  return (
    <Modal open={open} onClose={() => setOpen(false)}>
      <Command shouldFilter={false} className="flex flex-col" label="Buscar">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search size={16} className="text-faint" />
          <Command.Input
            autoFocus
            value={q}
            onValueChange={setQ}
            placeholder="Buscar páginas y tareas…"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          {loading && <span className="text-[12px] text-faint">Buscando…</span>}
        </div>
        <Command.List className="max-h-[52vh] overflow-y-auto p-1.5">
          {q.trim() && !loading && results.length === 0 && (
            <Command.Empty className="px-3 py-6 text-center text-[13px] text-faint">
              Nada con “{q.trim()}”.
            </Command.Empty>
          )}

          {!q.trim() && recents.length > 0 && (
            <Command.Group heading={<span className="label px-2">Recientes</span>}>
              {recents.map((p) => (
                <Item key={p.id} value={`r-${p.id}`} onSelect={() => go(`/p/${p.id}`)}>
                  <span className="w-5 text-center">{p.icon ?? <FileText size={15} className="mx-auto text-faint" />}</span>
                  <span className="truncate">{pathLabel(store.pageById, p.id)}</span>
                </Item>
              ))}
            </Command.Group>
          )}

          {results.some((r) => r.kind === "page") && (
            <Command.Group heading={<span className="label px-2">Páginas</span>}>
              {results
                .filter((r) => r.kind === "page")
                .map((r) =>
                  r.kind === "page" ? (
                    <Item key={r.id} value={`p-${r.id}`} onSelect={() => go(`/p/${r.id}`)}>
                      <span className="w-5 self-start pt-0.5 text-center">
                        {r.icon ?? <FileText size={15} className="mx-auto text-faint" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate">{r.title || "Sin título"}</span>
                        {r.snippet && <span className="block truncate text-[12px] text-muted">{r.snippet}</span>}
                      </span>
                    </Item>
                  ) : null,
                )}
            </Command.Group>
          )}

          {results.some((r) => r.kind === "task") && (
            <Command.Group heading={<span className="label px-2">Tareas</span>}>
              {results
                .filter((r) => r.kind === "task")
                .map((r) =>
                  r.kind === "task" ? (
                    <Item key={r.id} value={`t-${r.id}`} onSelect={() => go(`/tareas?t=${r.id}`)}>
                      <span className="flex w-5 justify-center">{STATUS_ICON[r.status]}</span>
                      <span className="truncate">{r.title}</span>
                    </Item>
                  ) : null,
                )}
            </Command.Group>
          )}

          <Command.Group heading={<span className="label px-2">Acciones</span>}>
            <Item value="new-page" onSelect={newPage}>
              <Plus size={15} className="mx-0.5 text-muted" />
              {q.trim() ? `Crear página “${q.trim()}”` : "Nueva página"}
            </Item>
            <Item value="new-task" onSelect={newTask}>
              <CheckSquare size={15} className="mx-0.5 text-muted" />
              {q.trim() ? `Crear tarea “${q.trim()}”` : "Nueva tarea"}
            </Item>
          </Command.Group>
        </Command.List>
      </Command>
    </Modal>
  );
}

function Item({ value, onSelect, children }: { value: string; onSelect: () => void; children: React.ReactNode }) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] text-ink"
    >
      {children}
    </Command.Item>
  );
}
