import { parseAmount, validDate, type Goal } from "./goals.ts";
import { calculateProgress, type Savings } from "./savings.ts";

export type Row = Goal & { savings: Savings };
export const sorts = {
  favorite: "Favoritas primeiro",
  priority: "Maior prioridade",
  deadline: "Prazo mais próximo",
  newest: "Mais recentes",
  oldest: "Mais antigas",
  largest: "Maior valor",
  smallest: "Menor valor",
  advanced: "Maior progresso",
  beginning: "Menor progresso",
  name: "Ordem alfabética",
};
export const dates = {
  month: "Este mês",
  d30: "Próximos 30 dias",
  d90: "Próximos 90 dias",
  year: "Este ano",
  next: "Próximo ano",
  specific: "Ano específico",
  range: "Intervalo de datas",
};
export const amounts = {
  a1000: "Até R$ 1.000",
  a5000: "Até R$ 5.000",
  a10000: "Até R$ 10.000",
  a50000: "Até R$ 50.000",
  above: "Acima de R$ 50.000",
  range: "Intervalo de valores",
};
export const statuses = { active: "Em andamento", completed: "Concluídas", expired: "Vencidas" };
export const defaults = {
  q: "",
  sort: "favorite",
  date: "",
  year: "",
  from: "",
  to: "",
  amount: "",
  min: "",
  max: "",
  category: "",
  priority: "",
  favorite: "",
  status: "",
  low: "",
  high: "",
};
export type Filters = typeof defaults;
const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const active = (g: Row) => !["completed", "expired"].includes(g.savings.status);
const progress = (g: Row) => calculateProgress(g.savings.saved, g.target_amount_cents).percent;
function money(value: string, fallback: number) {
  if (!value) return fallback;
  return /^0+(,00?)?$/.test(value) ? 0 : parseAmount(value);
}

export function organize(goals: Row[], f: Filters, today: string) {
  const q = normalize(f.q);
  const year = today.slice(0, 4);
  const prefix = (
    { month: today.slice(0, 7), year, next: String(Number(year) + 1), specific: f.year } as Record<
      string,
      string
    >
  )[f.date];
  let from = "",
    to = "9999-12-31";
  if (f.date === "d30" || f.date === "d90") {
    from = today;
    to = new Date(Date.parse(today) + Number(f.date.slice(1)) * 86400000).toISOString().slice(0, 10);
  }
  if (f.date === "range") {
    from = f.from;
    to = f.to;
  }
  if (
    (f.date === "range" && (!validDate(from) || !validDate(to) || from > to)) ||
    (f.date === "specific" && !/^[1-9]\d{3}$/.test(f.year))
  )
    return { error: "Informe um ano ou intervalo de datas válido.", rows: [] };
  const min = f.amount === "range" ? money(f.min, 0) : f.amount === "above" ? 5000001 : 0;
  const max =
    f.amount === "range"
      ? money(f.max, Infinity)
      : /^a\d+$/.test(f.amount)
        ? Number(f.amount.slice(1)) * 100
        : Infinity;
  if (min === null || max === null || min > max)
    return { error: "Confira os valores em reais e a ordem dos limites.", rows: [] };
  const low = Number(f.low || 0),
    high = Number(f.high || 100);
  if (!(0 <= low && low <= high && high <= 100))
    return { error: "Use percentuais de 0 a 100 em ordem crescente.", rows: [] };
  const scores = new Map<Row, number>();
  const rank = ["advanced", "beginning"].includes(f.sort);
  const rows = goals.filter((g) => {
    if (q && !normalize(g.name).includes(q)) return false;
    if (prefix && !g.deadline.startsWith(prefix)) return false;
    if (g.deadline < from || g.deadline > to || g.target_amount_cents < min || g.target_amount_cents > max)
      return false;
    if (
      (f.category && g.category !== f.category) ||
      (f.priority && Number(f.priority) !== (g.priority ?? 2)) ||
      (f.favorite && !g.favorite)
    )
      return false;
    if (f.status && f.status !== (active(g) ? "active" : g.savings.status)) return false;
    if (!rank && low === 0 && high === 100) return true;
    const p = progress(g);
    if (rank) scores.set(g, p);
    return p >= low && p <= high;
  });
  // A consulta já ordena por criação decrescente e UUID. O sort estável preserva os empates.
  if (f.sort === "oldest") rows.reverse();
  else if (f.sort !== "newest")
    rows.sort((a, b) => {
      const priority = (b.priority ?? 2) - (a.priority ?? 2);
      const favorite = Number(!!b.favorite) - Number(!!a.favorite);
      switch (f.sort) {
        case "priority":
          return priority || favorite;
        case "deadline":
          return a.deadline.localeCompare(b.deadline);
        case "name":
          return collator.compare(a.name, b.name);
        case "largest":
          return b.target_amount_cents - a.target_amount_cents;
        case "smallest":
          return a.target_amount_cents - b.target_amount_cents;
        case "advanced":
          return scores.get(b)! - scores.get(a)!;
        case "beginning":
          return scores.get(a)! - scores.get(b)!;
        default:
          return favorite || priority;
      }
    });
  return { rows };
}

export function overview(goals: Row[]) {
  const open = goals.filter(active).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const completed = goals.filter((g) => g.savings.status === "completed").length;
  const total = (fn: (g: Row) => number | bigint) => goals.reduce((v, g) => v + BigInt(fn(g)), BigInt(0));
  const milestones = [
    ["Primeira meta", goals.length > 0],
    ["Primeiro aporte", goals.some((g) => g.savings.saved > BigInt(0))],
    ...[25, 50, 75].map(
      (n) =>
        [
          n + "% de uma meta",
          goals.some((g) => g.savings.saved * BigInt(100) >= BigInt(n) * BigInt(g.target_amount_cents)),
        ] as const,
    ),
    ["Meta concluída", completed > 0],
    ["Três metas concluídas", completed >= 3],
  ] as const;
  return {
    open,
    completed,
    milestones,
    saved: total((g) => g.savings.saved),
    target: total((g) => g.target_amount_cents),
    remaining: total((g) => g.savings.remaining),
    monthly: total((g) => (active(g) ? (g.savings.monthly ?? 0) : 0)),
  };
}
