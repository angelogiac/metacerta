import type { SupabaseClient } from "@supabase/supabase-js";

export async function ensureSession(client: SupabaseClient) {
  // Apenas detecta uma sessão local. A autorização fica no PostgreSQL.
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  if (data.session) return;

  const result = await client.auth.signInAnonymously();
  if (result.error) throw result.error;
}
