import type { SupabaseClient } from "@supabase/supabase-js";

type Conversion = {
  p_goal: string;
  p_visit: string;
  p_owner: string;
  p_binding: string;
  p_origin: string;
};

export async function recordConversion(client: SupabaseClient, conversion: Conversion) {
  // A visita pode estar em trânsito. Nunca repetir a inserção financeira.
  for (const delay of [0, 400, 1200]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const result = await client.rpc("record_conversion", conversion)
        .abortSignal(AbortSignal.timeout(2000)).retry(false);
      if (!result.error && typeof result.data === "boolean") return result.data;
      if (result.status >= 400 && result.status < 500 && result.status !== 408) return false;
    } catch {
      // O cadastro financeiro já foi confirmado.
    }
  }
  return false;
}
