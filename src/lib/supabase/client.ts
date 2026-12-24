"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";
import { boundedFetch } from "./session";

export function createClient() {
  const { url, key } = supabaseConfig();
  return createBrowserClient(url, key, { global: { fetch: boundedFetch } });
}
