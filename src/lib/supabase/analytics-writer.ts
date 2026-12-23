import "server-only";

import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { analyticsProof } from "../analytics-proof";
import { supabaseConfig } from "./config";

// Nunca compartilhar a sessão de autenticação financeira com este cliente.
export async function analyticsWriter(visit: string, issueCookie = false) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  const key = process.env.ANALYTICS_HMAC_KEY;
  if (!secret || !key || key.length < 32) return null;

  const store = await cookies();
  const vercel = process.env.VERCEL === "1";
  const secure = vercel || process.env.NODE_ENV === "production";
  const name = secure ? "__Host-mc-visit" : "mc-visit-dev";
  const current = store.get(name)?.value;
  const valid = current && /^[0-9a-f]{64}$/.test(current);
  if (!valid && !issueCookie) return null;
  const seed = valid ? current : randomBytes(32).toString("hex");
  // Fora da Vercel, um único limite local. Não confiar em X-Forwarded-For arbitrário.
  const ip = vercel ? (await headers()).get("x-vercel-forwarded-for")?.trim() : "127.0.0.1";
  if (!ip) return null;
  const proof = analyticsProof(key, visit, seed, ip);
  if (!proof) return null;
  if (!valid) {
    store.set(name, seed, { httpOnly: true, sameSite: "lax", secure, path: "/" });
  }
  const client = createClient(supabaseConfig().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return { client, proof };
}
