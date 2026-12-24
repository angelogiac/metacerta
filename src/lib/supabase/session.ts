import type { User } from "@supabase/supabase-js";

export function permanent(user: User | null) {
  return !!user?.id && user.is_anonymous === false && !!user.email_confirmed_at;
}

export function greeting(value: unknown) {
  const name = typeof value === "string" ? value.trim().slice(0, 80) : "";
  return name ? "Bem-vindo, " + name + "!" : "Bem-vindo!";
}

export const boundedFetch: typeof fetch = async (input, init) => {
  const timeout = AbortSignal.timeout(12000);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  const url = input instanceof Request ? input.url : String(input);
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  const run = () => fetch(input, { ...init, signal });

  // O PostgREST já trata falhas transitórias. Aqui só repetimos a consulta
  // de identidade, uma vez e dentro do mesmo limite total de espera.
  if (method !== "GET" || !url.endsWith("/auth/v1/user")) return run();
  try {
    const response = await run();
    if (![502, 503, 504].includes(response.status) || response.headers.has("Retry-After")) return response;
    await response.body?.cancel();
  } catch (error) {
    if (signal.aborted || !(error instanceof TypeError)) throw error;
  }
  return run();
};
