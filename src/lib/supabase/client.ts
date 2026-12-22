"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";
import { ensureSession } from "./session";

export function createClient() {
  const { url, key } = supabaseConfig();
  return createBrowserClient(url, key);
}

// Chamar apenas na primeira ação que exigir uma identidade.
let pending: Promise<void> | undefined;

export function ensureVisitor() {
  pending ??= ensureSession(createClient()).finally(() => {
    pending = undefined;
  });
  return pending;
}
