import type { DataSource } from "./index";
import { createLocalSource } from "./local";
import { createSupabaseSource } from "./supabase";

export const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

let source: DataSource | null = null;
export function getSource(): DataSource {
  if (!source) source = hasSupabase ? createSupabaseSource() : createLocalSource();
  return source;
}
