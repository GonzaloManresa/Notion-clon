"use client";

import { Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { QuickAdd, TaskRow } from "./tasks";

/** Tareas vinculadas a una página, al pie de la misma. */
export function PageTasks({ pageId }: { pageId: string }) {
  const store = useStore();
  const tasks = store.tasks
    .filter((t) => t.page_id === pageId)
    .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || a.position - b.position);

  return (
    <section className="mt-10">
      <div className="label mb-2">Tareas de esta página</div>
      <div className="rounded-lg border border-line">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} showPage={false} />
        ))}
        <div className="relative">
          <Plus size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <QuickAdd defaults={{ page_id: pageId }} />
        </div>
      </div>
    </section>
  );
}
