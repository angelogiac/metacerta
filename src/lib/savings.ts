import type { Goal } from "./goals";

const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

export type Savings = {
  saved: bigint;
  remaining: number;
  monthly: number | null;
  months: number;
  status: "completed" | "expired" | "today" | "thisMonth" | "scheduled";
};

export function addContribution(total: bigint, cents: number) {
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new RangeError("Aporte inválido");
  return total + BigInt(cents);
}

export function calculateSavings(
  goal: Pick<Goal, "target_amount_cents" | "deadline">,
  saved = BigInt(0),
  reference = new Date(),
): Savings {
  const target = BigInt(goal.target_amount_cents);
  if (saved >= target) {
    return { saved, remaining: 0, monthly: 0, months: 0, status: "completed" };
  }

  // A diferença positiva cabe no limite seguro do objetivo.
  const balance = target - saved;
  const remaining = Number(balance);
  const today = calendar.format(reference);
  const { deadline } = goal;
  if (deadline < today) {
    return { saved, remaining, monthly: null, months: 0, status: "expired" };
  }

  const [year, month] = today.split("-").map(Number);
  const [endYear, endMonth] = deadline.split("-").map(Number);
  const gap = (endYear - year) * 12 + endMonth - month;
  const months = Math.max(1, gap);
  const divisor = BigInt(months);
  // Divisão inteira com arredondamento para cima, sem ponto flutuante.
  const monthly = Number((balance + divisor - BigInt(1)) / divisor);
  const status = deadline === today ? "today" : gap === 0 ? "thisMonth" : "scheduled";
  return { saved, remaining, monthly, months, status };
}
