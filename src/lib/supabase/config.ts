export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** Só true depois que a sessão Auth foi criada com sucesso no cliente. */
let cloudSyncActive = false;

export function isCloudSyncActive(): boolean {
  return isSupabaseConfigured() && cloudSyncActive;
}

export function setCloudSyncActive(active: boolean): void {
  cloudSyncActive = active;
}
