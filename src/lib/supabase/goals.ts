import { createClient } from "./server";
import type { Goal } from "../goals";

export async function authenticatedClient() {
  const client = await createClient();
  const { data, error } = await client.auth.getClaims();
  if (error) throw error;
  return data?.claims.sub ? client : null;
}

export async function readGoals(id?: string) {
  try {
    const client = await authenticatedClient();
    if (!client) return [];
    let query = client.from("goals")
      .select("id,name,category,target_amount_cents,deadline")
      .order("created_at", { ascending: false });
    if (id) query = query.eq("id", id);
    const { data, error } = await query.overrideTypes<Goal[], { merge: false }>();
    return error ? null : data;
  } catch {
    return null;
  }
}
