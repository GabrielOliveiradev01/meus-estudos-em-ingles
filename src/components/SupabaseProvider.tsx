"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureAuthSession } from "@/lib/supabase/auth-session";
import { createClient } from "@/lib/supabase/client";
import {
  isSupabaseConfigured,
  setCloudSyncActive,
} from "@/lib/supabase/config";
import { migrateLocalToSupabase } from "@/lib/data/migrate";

type DbStatus = "local" | "loading" | "connected" | "error";

interface SupabaseContextValue {
  status: DbStatus;
  supabase: SupabaseClient | null;
  ready: boolean;
  error: string | null;
}

const SupabaseContext = createContext<SupabaseContextValue>({
  status: "local",
  supabase: null,
  ready: true,
  error: null,
});

export function useDatabase() {
  return useContext(SupabaseContext);
}

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<DbStatus>(
    isSupabaseConfigured() ? "loading" : "local",
  );
  const [ready, setReady] = useState(!isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);

  const init = useCallback(async () => {
    setCloudSyncActive(false);

    if (!isSupabaseConfigured()) {
      setStatus("local");
      setReady(true);
      return;
    }

    try {
      const client = createClient();
      setSupabase(client);

      const auth = await ensureAuthSession(client);

      if (!auth.ok) {
        setStatus("local");
        setError(auth.message);
        setSupabase(null);
        return;
      }

      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        await migrateLocalToSupabase(client, user.id);
      }

      setCloudSyncActive(true);
      setStatus("connected");
      setError(null);
    } catch (err) {
      console.error("Supabase init:", err);
      setCloudSyncActive(false);
      setStatus("local");
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao conectar ao banco de dados",
      );
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void init();
  }, [init]);

  const value = useMemo(
    () => ({ status, supabase, ready, error }),
    [status, supabase, ready, error],
  );

  return (
    <SupabaseContext.Provider value={value}>
      {children}
    </SupabaseContext.Provider>
  );
}

export function DatabaseStatus() {
  const { status, error } = useDatabase();

  if (status === "local") {
    return (
      <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
        {error
          ? `Salvando no navegador. ${error}`
          : "Modo local — configure o Supabase em .env.local para salvar na nuvem."}
      </p>
    );
  }

  if (status === "loading") {
    return (
      <p className="mt-2 text-xs text-[var(--muted)]">Conectando ao banco...</p>
    );
  }

  return (
    <p className="mt-2 text-xs text-[var(--success)]">
      ● Dados salvos na nuvem (Supabase)
    </p>
  );
}
