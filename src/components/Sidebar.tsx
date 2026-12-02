"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronRight,
  CheckSquare,
  FileText,
  FolderInput,
  Home,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getSource } from "@/lib/data/source";
import type { PageMeta } from "@/lib/types";
import { descendantIds } from "@/lib/tree";
import { Avatar, Menu, cx } from "./ui";
import { MovePageDialog } from "./MovePageDialog";

const OPEN_KEY = "espacio-tree-open";

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const store = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [moving, setMoving] = useState<string | null>(null);

  useEffect(() => {
    try {
      setOpen(JSON.parse(localStorage.getItem(OPEN_KEY) ?? "{}"));
    } catch {
      /* ignore */
    }
  }, []);

  const setNodeOpen = (id: string, v: boolean) =>
    setOpen((o) => {
      const next = { ...o, [id]: v };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  const newPage = async (parent: string | null) => {
    const p = await store.createPage(parent);
    if (parent) setNodeOpen(parent, true);
    router.push(`/p/${p.id}`);
  };

  const remove = async (p: PageMeta) => {
    const n = countDescendants(store.pages, p.id);
    const msg = n
      ? `¿Borrar "${p.title || "Sin título"}" y sus ${n} subpáginas? No se puede deshacer.`
      : `¿Borrar "${p.title || "Sin título"}"? No se puede deshacer.`;
    if (!confirm(msg)) return;
    const viewing = pathname?.startsWith("/p/") ? pathname.slice(3) : null;
    const doomed = new Set([p.id, ...descendantIds(store.pages, p.id)]);
    await store.deletePage(p.id);
    if (viewing && doomed.has(viewing)) router.push("/");
  };

  const activeId = pathname?.startsWith("/p/") ? pathname.slice(3) : null;

  // Al abrir una página, desplegar sus ancestros en el árbol
  useEffect(() => {
    if (!activeId) return;
    const toOpen: string[] = [];
    let cur = store.pageById.get(activeId);
    while (cur?.parent_id) {
      toOpen.push(cur.parent_id);
      cur = store.pageById.get(cur.parent_id);
    }
    if (toOpen.some((id) => !open[id])) {
      setOpen((o) => ({ ...o, ...Object.fromEntries(toOpen.map((id) => [id, true])) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, store.pageById]);

  const favs = store.favorites.map((id) => store.pageById.get(id)).filter(Boolean) as PageMeta[];

  const renderNode = (p: PageMeta, depth: number): React.ReactNode => {
    const kids = store.childrenOf(p.id);
    const isOpen = open[p.id];
    const isFav = store.favorites.includes(p.id);
    return (
      <div key={p.id}>
        <div
          className={cx(
            "group flex h-[30px] cursor-pointer items-center gap-1 rounded-md pr-1 text-[13.5px]",
            activeId === p.id ? "bg-hover font-medium text-ink" : "text-ink/80 hover:bg-hover",
          )}
          style={{ paddingLeft: 6 + depth * 14 }}
          onClick={() => router.push(`/p/${p.id}`)}
        >
          <button
            aria-label={isOpen ? "Contraer" : "Expandir"}
            onClick={(e) => {
              e.stopPropagation();
              setNodeOpen(p.id, !isOpen);
            }}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-faint hover:bg-line hover:text-ink"
          >
            <ChevronRight size={13} className={cx("transition-transform", isOpen && "rotate-90")} />
          </button>
          <span className="w-5 shrink-0 text-center text-[15px] leading-none">
            {p.icon ?? <FileText size={15} className="mx-auto text-faint" />}
          </span>
          <span className="truncate">{p.title || "Sin título"}</span>
          <div className="ml-auto flex shrink-0 items-center opacity-0 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
            <Menu
              align="right"
              trigger={(t) => (
                <button aria-label="Opciones" onClick={t} className="rounded p-0.5 text-muted hover:bg-line">
                  <MoreHorizontal size={14} />
                </button>
              )}
              items={[
                {
                  label: isFav ? "Quitar de favoritos" : "Agregar a favoritos",
                  icon: isFav ? <StarOff size={14} /> : <Star size={14} />,
                  onClick: () => store.toggleFavorite(p.id),
                },
                { label: "Mover a…", icon: <FolderInput size={14} />, onClick: () => setMoving(p.id) },
                { label: "Borrar", icon: <Trash2 size={14} />, danger: true, onClick: () => remove(p) },
              ]}
            />
            <button
              aria-label="Nueva subpágina"
              onClick={() => newPage(p.id)}
              className="rounded p-0.5 text-muted hover:bg-line"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        {isOpen && (
          <div>
            {kids.length ? (
              kids.map((k) => renderNode(k, depth + 1))
            ) : (
              <div className="py-1 text-[12.5px] text-faint" style={{ paddingLeft: 34 + (depth + 1) * 14 }}>
                Sin subpáginas
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-line bg-side">
      <div className="flex items-center gap-2 px-3 pb-2 pt-3">
        <Menu
          trigger={(t) => (
            <button onClick={t} className="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 hover:bg-hover">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ink text-[12px] font-bold text-white">
                E
              </span>
              <span className="truncate text-[14px] font-semibold">Espacio</span>
            </button>
          )}
          items={[{ label: "Cerrar sesión", icon: <LogOut size={14} />, onClick: () => store.signOut() }]}
        />
        {store.user && (
          <span className="ml-auto">
            <Avatar name={store.user.name} />
          </span>
        )}
      </div>

      <nav className="space-y-0.5 px-2">
        <button
          onClick={onSearch}
          className="flex h-[30px] w-full items-center gap-2 rounded-md px-2 text-[13.5px] text-ink/80 hover:bg-hover"
        >
          <Search size={15} className="text-muted" /> Buscar
          <kbd className="ml-auto rounded border border-line bg-white px-1.5 text-[10.5px] text-faint">⌘K</kbd>
        </button>
        <NavLink href="/" icon={<Home size={15} />} label="Inicio" active={pathname === "/"} />
        <NavLink href="/tareas" icon={<CheckSquare size={15} />} label="Tareas" active={pathname === "/tareas"} />
      </nav>

      <div className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
        {favs.length > 0 && (
          <section className="mb-4">
            <div className="label px-2 pb-1">Favoritos</div>
            {favs.map((p) => (
              <Link
                key={p.id}
                href={`/p/${p.id}`}
                className={cx(
                  "flex h-[30px] items-center gap-2 rounded-md px-2 text-[13.5px]",
                  activeId === p.id ? "bg-hover font-medium" : "text-ink/80 hover:bg-hover",
                )}
              >
                <span className="w-5 text-center text-[15px] leading-none">
                  {p.icon ?? <FileText size={15} className="mx-auto text-faint" />}
                </span>
                <span className="truncate">{p.title || "Sin título"}</span>
              </Link>
            ))}
          </section>
        )}

        <section>
          <div className="group flex items-center px-2 pb-1">
            <span className="label">Páginas</span>
            <button
              aria-label="Nueva página"
              onClick={() => newPage(null)}
              className="ml-auto rounded p-0.5 text-muted opacity-0 hover:bg-hover group-hover:opacity-100"
            >
              <Plus size={14} />
            </button>
          </div>
          {store.childrenOf(null).map((p) => renderNode(p, 0))}
        </section>
      </div>

      <div className="border-t border-line p-2">
        <button
          onClick={() => newPage(null)}
          className="flex h-[32px] w-full items-center gap-2 rounded-md px-2 text-[13.5px] text-ink/80 hover:bg-hover"
        >
          <Plus size={15} className="text-muted" /> Nueva página
        </button>
        {getSource().mode === "demo" && (
          <div className="mt-1 rounded-md bg-accent-soft px-2 py-1.5 text-[11.5px] leading-snug text-[#8a5a12]">
            Modo demo: los datos quedan solo en este navegador.
          </div>
        )}
      </div>

      <MovePageDialog pageId={moving} onClose={() => setMoving(null)} />
    </aside>
  );
}

function NavLink({ href, icon, label, active }: { href: string; icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={cx(
        "flex h-[30px] items-center gap-2 rounded-md px-2 text-[13.5px]",
        active ? "bg-hover font-medium text-ink" : "text-ink/80 hover:bg-hover",
      )}
    >
      <span className="text-muted">{icon}</span>
      {label}
    </Link>
  );
}

function countDescendants(pages: PageMeta[], id: string): number {
  return descendantIds(pages, id).length;
}
