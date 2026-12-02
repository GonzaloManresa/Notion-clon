"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Circle, CircleCheck, CircleDot, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { STATUSES, STATUS_LABEL, type Task, type TaskStatus } from "@/lib/types";
import { Avatar, cx, useDismiss } from "./ui";

export const STATUS_ICON: Record<TaskStatus, React.ReactNode> = {
  todo: <Circle size={16} className="text-faint" />,
  doing: <CircleDot size={16} className="text-accent" />,
  done: <CircleCheck size={16} className="text-emerald-600" />,
};

export function nextStatus(s: TaskStatus): TaskStatus {
  return s === "todo" ? "doing" : s === "doing" ? "done" : "todo";
}

export function formatDue(d: string | null): { text: string; tone: "late" | "soon" | "normal" } | null {
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(d + "T00:00:00");
  const diff = Math.round((due.getTime() - today.getTime()) / 86400000);
  const text =
    diff === 0
      ? "Hoy"
      : diff === 1
        ? "Mañana"
        : diff === -1
          ? "Ayer"
          : due.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
  return { text, tone: diff < 0 ? "late" : diff <= 1 ? "soon" : "normal" };
}

/** Fila editable de una tarea. */
export function TaskRow({ task, showPage = true }: { task: Task; showPage?: boolean }) {
  const store = useStore();
  const [title, setTitle] = useState(task.title);
  useEffect(() => setTitle(task.title), [task.title]);
  const page = task.page_id ? store.pageById.get(task.page_id) : null;
  const done = task.status === "done";

  return (
    <div className="group flex min-h-[38px] items-center gap-2 border-b border-line/70 px-2 text-[13.5px] hover:bg-side">
      <button
        aria-label={`Estado: ${STATUS_LABEL[task.status]}`}
        title={`${STATUS_LABEL[task.status]} · click para avanzar`}
        onClick={() => store.updateTask(task.id, { status: nextStatus(task.status) })}
        className="shrink-0 rounded p-0.5 hover:bg-hover"
      >
        {STATUS_ICON[task.status]}
      </button>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && title !== task.title && store.updateTask(task.id, { title: title.trim() })}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={cx("min-w-0 flex-1 bg-transparent py-2 outline-none", done && "text-faint line-through")}
      />
      {showPage && page && (
        <Link
          href={`/p/${page.id}`}
          className="hidden max-w-[160px] shrink-0 items-center gap-1 truncate rounded px-1.5 py-0.5 text-[12px] text-muted hover:bg-hover sm:flex"
        >
          <span>{page.icon ?? "📄"}</span>
          <span className="truncate">{page.title || "Sin título"}</span>
        </Link>
      )}
      <DueField task={task} />
      <AssigneeField task={task} />
      <button
        aria-label="Borrar tarea"
        onClick={() => store.deleteTask(task.id)}
        className="shrink-0 rounded p-1 text-faint opacity-0 hover:bg-hover hover:text-red-600 group-hover:opacity-100"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export function DueField({ task }: { task: Task }) {
  const store = useStore();
  const due = formatDue(task.due_date);
  const late = due?.tone === "late" && task.status !== "done";
  return (
    <label
      className={cx(
        "relative flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[12px] hover:bg-hover",
        late ? "text-red-600" : due?.tone === "soon" && task.status !== "done" ? "text-accent" : "text-muted",
        !due && "opacity-0 group-hover:opacity-100",
      )}
    >
      <CalendarDays size={13} />
      {due?.text ?? "Fecha"}
      <input
        type="date"
        value={task.due_date ?? ""}
        onChange={(e) => store.updateTask(task.id, { due_date: e.target.value || null })}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  );
}

export function AssigneeField({ task }: { task: Task }) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const ref = useDismiss<HTMLDivElement>(open, () => setOpen(false));
  const who = store.members.find((m) => m.id === task.assignee_id);
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cx("flex items-center rounded-full p-0.5 hover:bg-hover", !who && "opacity-0 group-hover:opacity-100")}
        aria-label="Responsable"
      >
        {who ? <Avatar name={who.name} /> : <span className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-faint text-[10px] text-faint">+</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-1 w-[200px] rounded-lg border border-line bg-white p-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
          {store.members.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                store.updateTask(task.id, { assignee_id: m.id });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-hover"
            >
              <Avatar name={m.name} /> {m.name}
            </button>
          ))}
          {who && (
            <button
              onClick={() => {
                store.updateTask(task.id, { assignee_id: null });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-muted hover:bg-hover"
            >
              <X size={14} className="mx-[3px]" /> Sin responsable
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Input para agregar una tarea rápido. */
export function QuickAdd({
  defaults,
  placeholder = "Agregar tarea y Enter…",
  className = "pl-9",
}: {
  defaults?: Partial<Task>;
  placeholder?: string;
  className?: string;
}) {
  const store = useStore();
  const [v, setV] = useState("");
  return (
    <input
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={async (e) => {
        if (e.key === "Enter" && v.trim()) {
          const title = v.trim();
          setV("");
          await store.createTask({ title, assignee_id: store.user?.id ?? null, ...defaults });
        }
      }}
      placeholder={placeholder}
      className={cx("h-[38px] w-full bg-transparent px-2 text-[13.5px] outline-none placeholder:text-faint", className)}
    />
  );
}

/** Tablero kanban con arrastrar y soltar. */
export function TaskBoard({ tasks }: { tasks: Task[] }) {
  const store = useStore();
  const [over, setOver] = useState<TaskStatus | null>(null);

  return (
    <div className="grid min-w-[720px] grid-cols-3 gap-4">
      {STATUSES.map((s) => {
        const col = tasks.filter((t) => t.status === s);
        return (
          <div
            key={s}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(s);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData("text/task");
              if (id) store.updateTask(id, { status: s });
            }}
            className={cx("flex min-h-[300px] flex-col rounded-xl bg-side p-2 transition-colors", over === s && "bg-accent-soft")}
          >
            <div className="flex items-center gap-2 px-1.5 pb-2 pt-1">
              {STATUS_ICON[s]}
              <span className="text-[13px] font-semibold">{STATUS_LABEL[s]}</span>
              <span className="text-[12px] text-faint">{col.length}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {col.map((t) => (
                <BoardCard key={t.id} task={t} />
              ))}
            </div>
            <div className="relative mt-1 rounded-lg">
              <QuickAdd defaults={{ status: s }} placeholder="+ Nueva tarea" className="rounded-lg pl-2 hover:bg-white focus:bg-white" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BoardCard({ task }: { task: Task }) {
  const store = useStore();
  const page = task.page_id ? store.pageById.get(task.page_id) : null;
  const who = store.members.find((m) => m.id === task.assignee_id);
  const due = formatDue(task.due_date);
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/task", task.id)}
      className="group cursor-grab rounded-lg border border-line bg-white p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:cursor-grabbing"
    >
      <div className={cx("text-[13.5px] leading-snug", task.status === "done" && "text-faint line-through")}>{task.title}</div>
      <div className="mt-2 flex items-center gap-2 text-[12px] text-muted">
        {due && (
          <span className={cx(due.tone === "late" && task.status !== "done" && "text-red-600")}>
            {due.text}
          </span>
        )}
        {page && (
          <Link href={`/p/${page.id}`} className="truncate hover:underline">
            {page.icon ?? "📄"} {page.title || "Sin título"}
          </Link>
        )}
        <span className="ml-auto">{who && <Avatar name={who.name} size={18} />}</span>
      </div>
    </div>
  );
}
