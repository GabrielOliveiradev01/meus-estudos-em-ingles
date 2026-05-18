import type { SupabaseClient } from "@supabase/supabase-js";

const GUEST_CREDENTIALS_KEY = "english-app-guest-auth";

interface GuestCredentials {
  email: string;
  password: string;
}

interface GuestSessionResponse {
  email?: string;
  password?: string;
  access_token?: string;
  refresh_token?: string;
  error?: string;
  message?: string;
}

function loadGuestCredentials(): GuestCredentials | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(GUEST_CREDENTIALS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GuestCredentials;
  } catch {
    return null;
  }
}

function saveGuestCredentials(creds: GuestCredentials): void {
  localStorage.setItem(GUEST_CREDENTIALS_KEY, JSON.stringify(creds));
}

async function applySession(
  client: SupabaseClient,
  data: GuestSessionResponse,
): Promise<boolean> {
  if (data.access_token && data.refresh_token) {
    const { error } = await client.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });
    if (!error) return true;
  }

  if (data.email && data.password) {
    saveGuestCredentials({ email: data.email, password: data.password });
    const { error } = await client.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (!error) return true;
  }

  return false;
}

async function signInGuestFromStorage(
  client: SupabaseClient,
): Promise<boolean> {
  const creds = loadGuestCredentials();
  if (!creds) return false;

  const { error } = await client.auth.signInWithPassword(creds);
  return !error;
}

async function createGuestViaApi(
  client: SupabaseClient,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch("/api/auth/session", {
    method: "POST",
    credentials: "include",
  });

  const data = (await res.json()) as GuestSessionResponse;

  if (!res.ok) {
    return {
      ok: false,
      message:
        data.message ??
        data.error ??
        "Não foi possível criar sessão na nuvem.",
    };
  }

  if (await applySession(client, data)) {
    return { ok: true };
  }

  const {
    data: { session },
  } = await client.auth.getSession();

  if (session) return { ok: true };

  return { ok: false, message: "Sessão criada, mas não aplicada no navegador." };
}

/**
 * Garante sessão Auth via conta convidada (service role no servidor).
 */
export async function ensureAuthSession(
  client: SupabaseClient,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const {
    data: { session },
  } = await client.auth.getSession();

  if (session) return { ok: true };

  if (await signInGuestFromStorage(client)) {
    return { ok: true };
  }

  const guest = await createGuestViaApi(client);
  if (guest.ok) return { ok: true };

  return { ok: false, message: guest.message };
}
