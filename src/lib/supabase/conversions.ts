import type { SupabaseClient } from "@supabase/supabase-js";

export async function recordConversion(client: SupabaseClient, goal: string, visit: string) {
  // A visita pode estar em trânsito. Nunca repetir a inserção financeira.
  for (const delay of [0, 400, 1200]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const result = await client.rpc("record_conversion", { p_goal: goal, p_visit: visit })
        .abortSignal(AbortSignal.timeout(2000));
      if (result.data === true) return true;
    } catch {
      // O cadastro financeiro já foi confirmado.
    }
  }
  return false;
}
