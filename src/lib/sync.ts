// Synchronizacja między urządzeniami przez Supabase (tabela app_state, patrz supabase/schema.sql).
// Bez VITE_SUPABASE_URL aplikacja działa w trybie lokalnym.
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { store } from "./store";
import type { AppState } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export type SyncStatus = "lokalnie" | "łączenie" | "zsynchronizowano" | "zapisywanie" | "offline" | "błąd";

let status: SyncStatus = supabase ? "łączenie" : "lokalnie";
const subs = new Set<() => void>();
function setStatus(s: SyncStatus) {
  status = s;
  subs.forEach((f) => f());
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => status
  );

let timer: ReturnType<typeof setTimeout> | undefined;

async function push(userId: string, data: AppState) {
  if (!supabase) return;
  setStatus("zapisywanie");
  const { error } = await supabase.from("app_state").upsert({ user_id: userId, data, updated_at: data.updatedAt });
  setStatus(error ? (navigator.onLine ? "błąd" : "offline") : "zsynchronizowano");
}

// Uruchamiane po zalogowaniu. Zwraca funkcję sprzątającą.
export function startSync(session: Session): () => void {
  if (!supabase) return () => {};
  const sb = supabase;
  const userId = session.user.id;
  let alive = true;

  const pull = async () => {
    setStatus("łączenie");
    const { data: row, error } = await sb.from("app_state").select("data, updated_at").eq("user_id", userId).maybeSingle();
    if (!alive) return;
    if (error) return setStatus(navigator.onLine ? "błąd" : "offline");
    const local = store.get();
    if (row && row.updated_at > local.updatedAt) {
      store.replaceFromRemote(row.data as AppState);
      setStatus("zsynchronizowano");
    } else {
      await push(userId, local); // lokalna kopia nowsza (np. zmiany offline) albo pierwsze logowanie
    }
  };
  pull();

  const offChange = store.onLocalChange((s) => {
    clearTimeout(timer);
    timer = setTimeout(() => push(userId, s), 700);
  });

  const channel = sb
    .channel("app_state_" + userId)
    .on("postgres_changes", { event: "*", schema: "public", table: "app_state", filter: `user_id=eq.${userId}` }, (p) => {
      const row = p.new as { data?: AppState; updated_at?: string };
      if (row?.data && row.updated_at && row.updated_at > store.get().updatedAt) store.replaceFromRemote(row.data);
    })
    .subscribe();

  const onOnline = () => pull();
  const onVisible = () => document.visibilityState === "visible" && pull();
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisible);

  return () => {
    alive = false;
    offChange();
    sb.removeChannel(channel);
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
