"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Columns3, List, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { STATUSES, STATUS_LABEL } from "@/lib/types";
import { QuickAdd, STATUS_ICON, TaskBoard, TaskRow } from "@/components/tasks";
import { Avatar, cx } from "@/components/ui";

type View = "list" | "board";
const VIEW_KEY = "espacio-tasks-view";

export default function TareasPage() {
  return (
    <Suspense>
      <Tareas />
    </Suspense>
  );
}

function Tareas() {
  const store = useStore();
  const params = useSearchParams();
  const highlight = params.get("t");
  const [view, setView] = useState<View>("list");
  const [who, setWho] = useState<string | "all">("all");
  const [showDone, setShowDone] = useState(true);

  useEffect(() => {
    const v = localStorage.getItem(VIEW_KEY);
    if (v === "list" || v === "board") setView(v);
  }, []);
  const changeView = (v: View) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  useEffect(() => {
    if (!highlight) return;
    setView("list");
    setTimeout(() => document.getElementById(`task-${highlight}`)?.scrollIntoView({ block: "center" }), 50);
  }, [highlight]);

  const tasks = useMemo(
    () =>
      store.tasks
        .filter((t) => who === "all" || t.assignee_id === who)
        .filter((t) => showDone || t.status !== "done")
        .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || a.position - b.position),
    [store.tasks, who, showDone],
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1040px] px-6 pb-24 pt-14 md:px-12">
        <div className="mb-1 text-[40px] leading-none">✅</div>
        <h1 className="mb-6 text-[34px] font-bold tracking-[-0.02em]">Tareas</h1>

        <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-line pb-2">
          <div className="flex rounded-lg bg-side p-0.5">
            <ViewBtn active={view === "list"} onClick={() => changeView("list")} icon={<List size={14} />} label="Lista" />
            <ViewBtn active={view === "board"} onClick={() => changeView("board")} icon={<Columns3 size={14} />} label="Tablero" />
          </div>
          <div className="ml-2 flex items-center gap-1">
            <Chip active={who === "all"} onClick={() => setWho("all")}>
              Todas
            </Chip>
            {store.members.map((m) => (
              <Chip key={m.id} active={who === m.id} onClick={() => setWho(m.id)}>
                <Avatar name={m.name} size={16} />
                {m.id === store.user?.id ? "Mías" : m.name}
              </Chip>
            ))}
          </div>
          <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[12.5px] text-muted">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-[#d97706]" />
            Mostrar hechas
          </label>
        </div>

        {view === "board" ? (
          <div className="overflow-x-auto pb-4">
            <TaskBoard tasks={tasks} />
          </div>
        ) : (
          <div className="space-y-6">
            {STATUSES.filter((s) => showDone || s !== "done").map((s) => {
              const group = tasks.filter((t) => t.status === s);
              return (
                <section key={s}>
                  <div className="mb-1 flex items-center gap-2 px-2">
                    {STATUS_ICON[s]}
                    <span className="text-[13px] font-semibold">{STATUS_LABEL[s]}</span>
                    <span className="text-[12px] text-faint">{group.length}</span>
                  </div>
                  <div className="border-t border-line">
                    {group.map((t) => (
                      <div
                        key={t.id}
                        id={`task-${t.id}`}
                        className={cx(highlight === t.id && "rounded bg-accent-soft")}
                      >
                        <TaskRow task={t} />
                      </div>
                    ))}
                    <div className="relative">
                      <Plus size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                      <QuickAdd
                        defaults={{ status: s, ...(who !== "all" ? { assignee_id: who } : {}) }}
                        placeholder={`Agregar a “${STATUS_LABEL[s]}”…`}
                      />
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ViewBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12.5px]",
        active ? "bg-white font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-muted hover:text-ink",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12.5px]",
        active ? "border-ink/20 bg-ink text-white" : "border-line text-muted hover:bg-hover",
      )}
    >
      {children}
    </button>
  );
}
