import type { SupabaseClient } from "@supabase/supabase-js";
import type { Goal } from "../goals";

type Amount = { amount_cents: number };
type Transaction = Amount & { occurred_on: string; id: string; description: string | null };
type Snapshot = Goal & {
  totals: { count: number }[];
  entries: Amount[];
  history?: Transaction[];
};

const pageSize = 10;
const fields = "id,name,category,target_amount_cents,deadline,created_at,updated_at,priority,favorite,icon,color";
const amounts = "totals:transactions(count),entries:transactions(amount_cents)";
const history = "history:transactions(id,amount_cents,description,occurred_on)";

export function historyPage(items: Transaction[] | undefined, count: number, page: number) {
  const start = (page - 1) * pageSize;
  if (page > 1 && start >= count) return { outOfRange: true } as const;
  if (!items || items.length !== Math.min(pageSize, count - start)) return null;
  return { outOfRange: false, items, count, pages: Math.ceil(count / pageSize) } as const;
}

// A API pode limitar também as linhas de uma relação embutida.
// Não aceite saldos parciais nem transfira as descrições fora da página pedida.
async function completeEntries(client: SupabaseClient, row: Snapshot, total: number) {
  while (row.entries.length < total) {
    const offset = row.entries.length;
    const { data, error, count } = await client.from("transactions")
      .select("amount_cents", { count: "exact" })
      .eq("goal_id", row.id)
      .order("id")
      .range(offset, offset + 999);
    if (error || count !== total || !data?.length) throw new Error("Consulta de aportes incompleta");
    row.entries.push(...data);
  }
  if (row.entries.length !== total) throw new Error("Saldo inconsistente");
}

export async function readSnapshot(client: SupabaseClient, id?: string, page = 1) {
  const rows: Snapshot[] = [];
  const start = (page - 1) * pageSize;
  while (true) {
    let query = client.from("goals")
      .select([fields, amounts, ...(id ? [history] : [])].join(","), { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .order("id", { referencedTable: "entries" })
      .range(rows.length, rows.length + 999);
    if (id) {
      const order = { referencedTable: "history", ascending: false };
      query = query.eq("id", id)
        .order("occurred_on", order).order("created_at", order).order("id", order)
        .range(start, start + pageSize - 1, order);
    }
    const { data, error, count } = await query.overrideTypes<Snapshot[], { merge: false }>();
    if (error || count === null || !data) throw new Error("Falha ao consultar metas");
    rows.push(...data);
    if (rows.length >= count) break;
    if (!data.length) throw new Error("Consulta de metas incompleta");
  }
  for (const row of rows) {
    const total = row.totals[0]?.count;
    if (!Number.isSafeInteger(total) || total < 0) throw new Error("Contagem de aportes inválida");
    if (row.entries.length !== total) await completeEntries(client, row, total);
  }
  return rows;
}
