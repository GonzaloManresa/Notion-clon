"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, MoreHorizontal, Plus, SmilePlus, Star, Trash2, FolderInput } from "lucide-react";
import { getSource } from "@/lib/data/source";
import { useBreadcrumbs, useStore } from "@/lib/store";
import { descendantIds } from "@/lib/tree";
import type { Page } from "@/lib/types";
import { EmojiPicker, Menu, cx, useDismiss } from "@/components/ui";
import { MovePageDialog } from "@/components/MovePageDialog";
import { PageTasks } from "@/components/PageTasks";

const Editor = dynamic(() => import("@/components/Editor"), {
  ssr: false,
  loading: () => <div className="h-40" />,
});

type SaveState = "idle" | "saving" | "saved" | "error";

export default function PageView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const crumbs = useBreadcrumbs(id);
  const [page, setPage] = useState<Page | null | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [save, setSave] = useState<SaveState>("idle");
  const [picker, setPicker] = useState(false);
  const [moving, setMoving] = useState(false);
  const pickerRef = useDismiss<HTMLDivElement>(picker, () => setPicker(false));

  // Guardado diferido del contenido
  const pending = useRef<{ content: unknown[]; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    setSave("saving");
    try {
      await getSource().updatePage(id, { content: p.content, content_text: p.text });
      setSave("saved");
    } catch {
      setSave("error");
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    setPage(undefined);
    getSource()
      .getPage(id)
      .then((p) => {
        if (!alive) return;
        setPage(p);
        setTitle(p?.title ?? "");
        if (p) store.touchRecent(p.id);
      });
    return () => {
      alive = false;
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        flush();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [flush]);

  // Título: se refleja al instante en el sidebar y se guarda con un pequeño delay
  const titleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTitle = (v: string) => {
    setTitle(v);
    store.patchPageMeta(id, { title: v });
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => store.savePageMeta(id, { title: v }), 400);
  };

  const meta = store.pageById.get(id);
  const icon = meta?.icon ?? page?.icon ?? null;
  const isFav = store.favorites.includes(id);
  const kids = store.childrenOf(id);

  if (page === undefined) {
    return <div className="mx-auto max-w-[760px] px-12 pt-24 text-[13px] text-faint">Cargando…</div>;
  }
  if (page === null) {
    return (
      <div className="mx-auto max-w-[760px] px-12 pt-24">
        <p className="text-[15px] text-muted">Esta página no existe o fue borrada.</p>
        <Link href="/" className="mt-3 inline-block text-[14px] text-accent hover:underline">
          Volver al inicio
        </Link>
      </div>
    );
  }

  const remove = async () => {
    const n = descendantIds(store.pages, id).length;
    if (!confirm(n ? `¿Borrar esta página y sus ${n} subpáginas?` : "¿Borrar esta página?")) return;
    pending.current = null;
    await store.deletePage(id);
    router.push("/");
  };

  return (
    <div className="flex h-full flex-col">
      {/* Barra superior */}
      <header className="flex h-12 shrink-0 items-center gap-1 pl-12 pr-4 text-[13px] md:px-4">
        <nav className="flex min-w-0 items-center gap-1 text-muted">
          {crumbs.map((c, i) => (
            <span key={c.id} className="flex min-w-0 items-center gap-1">
              {i > 0 && <span className="text-faint">/</span>}
              <Link href={`/p/${c.id}`} className="flex min-w-0 items-center gap-1 rounded px-1.5 py-0.5 hover:bg-hover">
                <span>{c.icon ?? ""}</span>
                <span className={cx("truncate", i === crumbs.length - 1 && "text-ink")}>{c.title || "Sin título"}</span>
              </Link>
            </span>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <span className="mr-2 text-[12px] text-faint">
            {save === "saving" ? "Guardando…" : save === "saved" ? "Guardado" : save === "error" ? "Error al guardar" : ""}
          </span>
          <button
            aria-label={isFav ? "Quitar de favoritos" : "Agregar a favoritos"}
            onClick={() => store.toggleFavorite(id)}
            className="rounded-md p-1.5 hover:bg-hover"
          >
            <Star size={16} className={isFav ? "fill-accent text-accent" : "text-muted"} />
          </button>
          <Menu
            align="right"
            trigger={(t) => (
              <button aria-label="Más opciones" onClick={t} className="rounded-md p-1.5 text-muted hover:bg-hover">
                <MoreHorizontal size={16} />
              </button>
            )}
            items={[
              { label: "Mover a…", icon: <FolderInput size={14} />, onClick: () => setMoving(true) },
              { label: "Borrar página", icon: <Trash2 size={14} />, danger: true, onClick: remove },
            ]}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <article className="mx-auto max-w-[760px] px-6 pb-40 pt-16 md:px-12">
          {/* Ícono */}
          <div ref={pickerRef} className="relative">
            {icon ? (
              <button
                onClick={() => setPicker((v) => !v)}
                className="mb-3 rounded-lg p-1 text-[56px] leading-none hover:bg-hover"
                aria-label="Cambiar ícono"
              >
                {icon}
              </button>
            ) : (
              <button
                onClick={() => setPicker((v) => !v)}
                className="mb-2 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] text-faint hover:bg-hover hover:text-muted"
              >
                <SmilePlus size={15} /> Agregar ícono
              </button>
            )}
            {picker && (
              <div className="absolute left-0 top-full z-40">
                <EmojiPicker
                  onPick={(e) => {
                    store.savePageMeta(id, { icon: e });
                    setPicker(false);
                  }}
                  onClear={
                    icon
                      ? () => {
                          store.savePageMeta(id, { icon: null });
                          setPicker(false);
                        }
                      : undefined
                  }
                />
              </div>
            )}
          </div>

          {/* Título */}
          <textarea
            value={title}
            onChange={(e) => onTitle(e.target.value.replace(/\n/g, ""))}
            placeholder="Sin título"
            rows={1}
            autoFocus={!page.title}
            className="mb-4 block w-full resize-none overflow-hidden bg-transparent text-[38px] font-bold leading-tight tracking-[-0.02em] outline-none placeholder:text-[#d6d3cd]"
            style={{ fieldSizing: "content" } as React.CSSProperties}
          />

          {/* Contenido */}
          <div className="-mx-[54px]">
            <Editor
              key={id}
              initialContent={page.content}
              onChange={(content, text) => {
                pending.current = { content, text };
                setSave("saving");
                if (timer.current) clearTimeout(timer.current);
                timer.current = setTimeout(flush, 700);
              }}
            />
          </div>

          {/* Subpáginas */}
          <section className="mt-12 border-t border-line pt-6">
            <div className="mb-2 flex items-center">
              <span className="label">Subpáginas</span>
              <button
                onClick={async () => {
                  const p = await store.createPage(id);
                  router.push(`/p/${p.id}`);
                }}
                className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12.5px] text-muted hover:bg-hover"
              >
                <Plus size={13} /> Nueva subpágina
              </button>
            </div>
            {kids.length ? (
              <div className="grid gap-1">
                {kids.map((k) => (
                  <Link
                    key={k.id}
                    href={`/p/${k.id}`}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[14px] hover:bg-hover"
                  >
                    <span className="w-5 text-center">{k.icon ?? <FileText size={15} className="mx-auto text-faint" />}</span>
                    <span className="underline decoration-line underline-offset-4">{k.title || "Sin título"}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="px-2 text-[13px] text-faint">Todavía no hay subpáginas.</p>
            )}
          </section>

          <PageTasks pageId={id} />
        </article>
      </div>

      <MovePageDialog pageId={moving ? id : null} onClose={() => setMoving(false)} />
    </div>
  );
}
