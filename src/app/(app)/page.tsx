"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { pathLabel } from "@/lib/tree";
import { TaskRow } from "@/components/tasks";

function greeting() {
  const h = new Date().getHours();
  return h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "recién";
  if (mins < 60) return `hace ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} d`;
}

export default function Home() {
  const store = useStore();
  const router = useRouter();

  const recent = (store.recents.length
    ? store.recents.map((id) => store.pageById.get(id)!)
    : [...store.pages].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  )
    .filter(Boolean)
    .slice(0, 6);

  const mine = store.tasks
    .filter((t) => t.assignee_id === store.user?.id && t.status !== "done")
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"))
    .slice(0, 8);

  const nameOf = (id: string | null) => store.members.find((m) => m.id === id)?.name;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[920px] px-6 pb-24 pt-16 md:px-12">
        <h1 className="text-[30px] font-bold tracking-[-0.02em]">
          {greeting()}
          {store.user ? `, ${store.user.name}` : ""}
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          {new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
        </p>

        <section className="mt-10">
          <div className="mb-3 flex items-center">
            <span className="label">Seguí donde dejaste</span>
            <button
              onClick={async () => router.push(`/p/${(await store.createPage(null)).id}`)}
              className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] text-muted hover:bg-hover"
            >
              <Plus size={13} /> Nueva página
            </button>
          </div>
          {recent.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {recent.map((p) => (
                <Link
                  key={p.id}
                  href={`/p/${p.id}`}
                  className="group rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                >
                  <div className="mb-6 text-[26px] leading-none">
                    {p.icon ?? <FileText size={24} className="text-faint" />}
                  </div>
                  <div className="truncate text-[14px] font-medium">{p.title || "Sin título"}</div>
                  <div className="mt-0.5 truncate text-[12px] text-faint">
                    {p.parent_id ? pathLabel(store.pageById, p.parent_id) + " · " : ""}
                    {ago(p.updated_at)}
                    {nameOf(p.updated_by) ? ` · ${nameOf(p.updated_by)}` : ""}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[13.5px] text-faint">Todavía no hay páginas. Creá la primera.</p>
          )}
        </section>

        <section className="mt-12">
          <div className="mb-2 flex items-center">
            <span className="label">Mis tareas pendientes</span>
            <Link href="/tareas" className="ml-auto flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">
              Ver todas <ArrowRight size={13} />
            </Link>
          </div>
          <div className="border-t border-line">
            {mine.length ? (
              mine.map((t) => <TaskRow key={t.id} task={t} />)
            ) : (
              <p className="px-2 py-4 text-[13.5px] text-faint">Nada pendiente. 🎉</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
