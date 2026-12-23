import { cache } from "react";
import { createClient } from "./server";
import type { Goal } from "../goals";
import { addContribution, calculateSavings } from "../savings";
import type { SupabaseClient } from "@supabase/supabase-js";

async function readBalances(client: SupabaseClient, id?: string) {
  const balances = new Map<string, bigint>();
  let offset = 0;
  // A RLS restringe o painel ao dono. Nos detalhes, restringimos também à meta.
  while (true) {
    let query = client.from("transactions")
      .select("goal_id,amount_cents", { count: "exact" })
      .order("id").range(offset, offset + 999);
    if (id) query = query.eq("goal_id", id);
    const { data, error, count } = await query;
    if (error || count === null) throw new Error("Falha ao consultar aportes");
    for (const { goal_id, amount_cents } of data) {
      balances.set(goal_id, addContribution(balances.get(goal_id) ?? BigInt(0), amount_cents));
    }
    offset += data.length;
    if (offset >= count) return balances;
    if (!data.length) throw new Error("Consulta de aportes incompleta");
  }
}

export const authenticatedClient = cache(async () => {
  const client = await createClient();
  const { data, error } = await client.auth.getClaims();
  if (error) throw error;
  return data?.claims.sub ? client : null;
});

async function readGoalRows(client: SupabaseClient, id?: string) {
  // O total do painel deve incluir também as metas além da primeira página.
  const goals: Goal[] = [];
  while (true) {
    let query = client.from("goals")
      .select("id,name,category,target_amount_cents,deadline", { count: "exact" })
      .order("created_at", { ascending: false }).order("id")
      .range(goals.length, goals.length + 999);
    if (id) query = query.eq("id", id);
    const { data, error, count } = await query.overrideTypes<Goal[], { merge: false }>();
    if (error || count === null) return null;
    goals.push(...data);
    if (goals.length >= count) break;
    if (!data.length) return null;
  }
  return goals;
}

export async function readGoals(id?: string) {
  try {
    const client = await authenticatedClient();
    if (!client) return [];
    // No painel as duas consultas usam a mesma sessão e filtros RLS independentes.
    const [goals, panelBalances] = await Promise.all([
      readGoalRows(client, id),
      id ? null : readBalances(client),
    ]);
    if (!goals) return null;
    if (!goals.length) return [];
    const balances = panelBalances ?? await readBalances(client, id);
    const now = new Date();
    return goals.map(goal => ({
      ...goal,
      savings: calculateSavings(goal, balances.get(goal.id), now),
    }));
  } catch {
    return null;
  }
}
