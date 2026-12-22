import type { SupabaseClient } from "@supabase/supabase-js";

type Transaction = {
  id: string;
  amount_cents: number;
  description: string | null;
  occurred_on: string;
};

const pageSize = 10;

export async function readTransactions(client: SupabaseClient, goalId: string, page: number) {
  const start = (page - 1) * pageSize;
  const { data, count, error } = await client.from("transactions")
    .select("id,amount_cents,description,occurred_on", { count: "exact" })
    .eq("goal_id", goalId)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + pageSize - 1)
    .overrideTypes<Transaction[], { merge: false }>();

  if (error?.code === "PGRST103" && page > 1) return { outOfRange: true } as const;
  if (error || count === null || !data) return null;
  if (page > 1 && start >= count) return { outOfRange: true } as const;
  if (data.length !== Math.min(pageSize, count - start)) return null;
  return { outOfRange: false, items: data, count, pages: Math.ceil(count / pageSize) } as const;
}
