"use server";

import { isVisitId } from "../lib/analytics";
import { validateUtms } from "../lib/utm";
import { analyticsWriter } from "../lib/supabase/analytics-writer";

export async function recordVisit(id: string, input: unknown) {
  if (!isVisitId(id)) return false;
  const utms = validateUtms(input);
  if (!utms) return false;
  try {
    const writer = await analyticsWriter(id, true);
    if (!writer) return false;
    const { data, error } = await writer.client.rpc("record_visit", {
      p_visit: id, p_utms: utms, ...writer.proof,
    }).abortSignal(AbortSignal.timeout(2500)).retry(false);
    return !error && data === true;
  } catch {
    return false;
  }
}
