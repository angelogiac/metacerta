"use server";

import { isVisitId } from "../lib/analytics";
import { validateUtms } from "../lib/utm";
import { createClient } from "../lib/supabase/server";

export async function recordVisit(id: string, input: unknown) {
  if (!isVisitId(id)) return false;
  const utms = validateUtms(input);
  if (!utms) return false;
  try {
    const client = await createClient();
    const { error } = await client.rpc("record_visit", { p_visit: id, p_utms: utms })
      .abortSignal(AbortSignal.timeout(2500));
    return !error;
  } catch {
    return false;
  }
}
