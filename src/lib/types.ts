export type PageMeta = {
  id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  position: number;
  updated_at: string;
  updated_by: string | null;
};

export type Page = PageMeta & {
  // BlockNote document (array of blocks). Stored as JSON.
  content: unknown[] | null;
  content_text: string;
};

export type TaskStatus = "todo" | "doing" | "done";

export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  assignee_id: string | null;
  due_date: string | null; // YYYY-MM-DD
  page_id: string | null;
  position: number;
  created_at: string;
};

export type Member = {
  id: string;
  name: string;
  email: string;
};

export type SearchResult =
  | { kind: "page"; id: string; title: string; icon: string | null; snippet: string }
  | { kind: "task"; id: string; title: string; status: TaskStatus };

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "Por hacer",
  doing: "En curso",
  done: "Hecho",
};

export const STATUSES: TaskStatus[] = ["todo", "doing", "done"];
