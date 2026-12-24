import { cache } from "react";
import { createClient } from "./server";
import type { Goal } from "../goals";
import { addContribution, calculateSavings } from "../savings";
import type { SupabaseClient } from "@supabase/supabase-js";

async function readBalances(client: SupabaseClient, id?: string) {
  const balances = new Map<string, bigint>();
  const daily = new Map<string, bigint>();
  let offset = 0;
  // A RLS restringe o painel ao dono. Nos detalhes, restringimos também à meta.
  while (true) {
    let query = client
      .from("transactions")
      .select("goal_id,amount_cents,occurred_on", { count: "exact" })
      .order("id")
      .range(offset, offset + 999);
    if (id) query = query.eq("goal_id", id);
    const { data, error, count } = await query;
    if (error || count === null) throw new Error("Falha ao consultar aportes");
    for (const { goal_id, amount_cents, occurred_on } of data) {
      daily.set(occurred_on, addContribution(daily.get(occurred_on) ?? BigInt(0), amount_cents));
      balances.set(goal_id, addContribution(balances.get(goal_id) ?? BigInt(0), amount_cents));
    }
    offset += data.length;
    if (offset >= count) return { balances, daily: [...daily].sort(([a], [b]) => a.localeCompare(b)) };
    if (!data.length) throw new Error("Consulta de aportes incompleta");
  }
}

const session = cache(async () => {
  const client = await createClient();
  const { data, error } = await client.auth.getClaims();
  if (error) throw error;
  return data?.claims.sub ? { client, scope: data.claims.sub } : null;
});

export const authenticatedClient = async () => (await session())?.client ?? null;

async function readGoalRows(client: SupabaseClient, id?: string): Promise<Goal[] | null> {
  // O total do painel deve incluir também as metas além da primeira página.
  const goals: Goal[] = [];
  while (true) {
    let query = client
      .from("goals")
      .select(
        "id,name,category,target_amount_cents,deadline,created_at,priority,favorite,icon,color",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .order("id")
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

export async function readPortfolio(id?: string) {
  try {
    const identity = await session();
    if (!identity) return { goals: [], daily: [], scope: "" };
    const { client, scope } = identity;
    // A sessão e a RLS são compartilhadas. Nos detalhes ambas as consultas filtram pelo UUID.
    const [goals, { balances, daily }] = await Promise.all([
      readGoalRows(client, id),
      readBalances(client, id),
    ]);
    if (!goals) return null;
    if (!goals.length) return { goals: [], daily: [], scope: "" };
    const now = new Date();
    return {
      scope,
      daily,
      goals: goals.map((goal) => ({
        ...goal,
        savings: calculateSavings(goal, balances.get(goal.id), now),
      })),
    };
  } catch {
    return null;
  }
}
