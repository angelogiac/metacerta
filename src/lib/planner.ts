import { parseAmount, type Goal } from "./goals.ts";
import { calculateSavings } from "./savings.ts";

export type Objective = Pick<Goal, "id" | "name" | "icon" | "category" | "priority" | "deadline" | "target_amount_cents"> & { saved: bigint };
export type Strategy = "balanced" | "priority" | "deadline";
const zero = BigInt(0);
const one = BigInt(1);
const min = (a: bigint, b: bigint) => a < b ? a : b;
const month = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;

export function parseBudget(value: string) {
  const raw = value.trim();
  if (raw.length > 24) return null;
  if (/^(?:R\$\s*)?0+(?:,0{1,2})?$/.test(raw)) return zero;
  const cents = parseAmount(raw);
  return cents === null ? null : BigInt(cents);
}

export function requirements(goals: Objective[], today: string) {
  const reference = new Date(today + "T12:00:00Z");
  return goals.flatMap(goal => {
    const savings = calculateSavings(goal, goal.saved, reference);
    if (!savings.remaining) return [];
    const priority: 1 | 2 | 3 = goal.priority === 1 || goal.priority === 3 ? goal.priority : 2;
    return [{
      goal,
      balance: BigInt(savings.remaining),
      expired: savings.status === "expired",
      due: month(goal.deadline) - month(today),
      priority,
    }];
  });
}
type Need = ReturnType<typeof requirements>[number];

// O denominador comum representa 1 / meses sem arredondar os pesos.
function deadlineWeights(rows: Need[]) {
  const months = rows.map(row => BigInt(Math.max(1, row.due)));
  const common = months.reduce((multiple, term) => {
    let a = multiple, b = term;
    while (b) [a, b] = [b, a % b];
    return multiple / a * term;
  }, one);
  return months.map(term => common / term);
}

function weighted(rows: Need[], budget: bigint, weights: bigint[]) {
  const amounts = rows.map(() => zero);
  const ranked = rows.map(({ balance, goal }, i) =>
    ({ balance, weight: weights[i], id: goal.id, i }));
  // Ordenar por saldo/peso sem converter os valores em ponto flutuante.
  ranked.sort((a, b) => {
    const diff = a.balance * b.weight - b.balance * a.weight;
    return diff < zero ? -1 : diff > zero ? 1 : 0;
  });
  let totalWeight = ranked.reduce((sum, row) => sum + row.weight, zero);
  let unused = budget;
  for (let k = 0; k < ranked.length && unused; k++) {
    const row = ranked[k];
    if (row.balance * totalWeight <= unused * row.weight) {
      amounts[row.i] = row.balance;
      unused -= row.balance;
      totalWeight -= row.weight;
      continue;
    }
    // Nenhuma cota restante excede o saldo. Arredondar apenas agora.
    const pool = unused;
    const fractions = ranked.slice(k).map(({ i, id, weight }) => {
      const numerator = pool * weight;
      amounts[i] = numerator / totalWeight;
      unused -= amounts[i];
      return { i, id, remainder: numerator % totalWeight };
    });
    if (unused) {
      fractions.sort((a, b) => a.remainder === b.remainder
        ? a.id.localeCompare(b.id) : a.remainder > b.remainder ? -1 : 1);
      for (const { i } of fractions) {
        if (!unused) break;
        amounts[i] += one;
        unused -= one;
      }
    }
    break;
  }
  return { amounts, unused };
}

export function distribute(rows: Need[], budget: bigint, strategy: Strategy) {
  if (budget < zero) throw new RangeError("Orçamento negativo");
  if (strategy === "priority") return weighted(rows, budget, rows.map(row => BigInt(row.priority)));
  if (strategy === "deadline") return weighted(rows, budget, deadlineWeights(rows));
  const amounts = rows.map(() => zero);
  const group = rows.map((_, i) => i);
  let unused = budget;
  group.sort((i, j) => rows[i].balance < rows[j].balance ? -1 : rows[i].balance > rows[j].balance ? 1 : 0);
  for (let k = 0; k < group.length && unused; k++) {
    const i = group[k];
    const count = BigInt(group.length - k);
    const share = unused / count;
    if (rows[i].balance <= share) {
      amounts[i] = rows[i].balance;
      unused -= amounts[i];
      continue;
    }
    // Todos os saldos restantes comportam a cota e até um centavo extra.
    const extra = Number(unused % count);
    const tied = group.slice(k);
    if (extra) tied.sort((a, b) => rows[a].goal.id.localeCompare(rows[b].goal.id));
    tied.forEach((index, j) => { amounts[index] = share + (j < extra ? one : zero); });
    unused = zero;
    break;
  }
  return { amounts, unused };
}

export function simulate(rows: Need[], today: string, budget: bigint, strategy: Strategy) {
  const first = distribute(rows, budget, strategy);
  const finish = new Map<string, bigint>();
  let pending = rows;
  let elapsed = zero;
  let finalUnused = first.unused;
  while (budget > zero && pending.length) {
    const allocation = elapsed ? distribute(pending, budget, strategy) : first;
    finalUnused = allocation.unused;
    // Só agrupamos meses com rateio idêntico. Antes de um aporte parcial
    // recalculamos o mês inteiro para redistribuir cada centavo liberado.
    let repeat: bigint | undefined;
    allocation.amounts.forEach((amount, i) => {
      if (!amount) return;
      // Uma cota fracionária pode mudar o desempate no mês da quitação.
      const balance = pending[i].balance;
      const full = strategy === "priority" && balance > amount
        ? (balance - one) / amount : balance / amount;
      repeat = repeat === undefined ? full : min(repeat, full);
    });
    if (!repeat) throw new Error("Rateio sem avanço");
    // Com prazos distintos, a proporção muda mesmo sem quitação.
    // Prazos iguais (ou todos com peso máximo) continuam iguais no futuro.
    const dynamic = strategy === "deadline" && pending.some(row =>
      Math.max(1, row.due) !== Math.max(1, pending[0].due));
    const duration = dynamic ? one : repeat;
    elapsed += duration;
    pending = pending.flatMap((row, i) => {
      const balance = row.balance - duration * allocation.amounts[i];
      if (balance) return [{ ...row, balance, due: dynamic ? row.due - 1 : row.due }];
      finish.set(row.goal.id, elapsed);
      return [];
    });
  }

  // Um único orçamento mensal exige um calendário comum a todas as metas.
  const immediate = rows.some(row => row.due <= 0);
  const start = BigInt(month(today)) + (immediate ? zero : one);
  const items = rows.map((row, i) => {
    const cycles = finish.get(row.goal.id);
    const duration = cycles === undefined ? null : cycles - (immediate ? one : zero);
    const date = cycles === undefined ? null : start + cycles - one;
    const forecast = date !== null && date < BigInt(120000) ? Number(date) : null;
    const delta = forecast === null ? null : forecast - month(row.goal.deadline);
    return { ...row, amount: first.amounts[i], cycles, duration, forecast, delta };
  });
  const punctual = items.filter(x => !x.expired && x.delta !== null && x.delta <= 0).length;
  return { items, budget, punctual, unused: first.unused, finalUnused, elapsed, immediate };
}

export type Plan = ReturnType<typeof simulate>;
