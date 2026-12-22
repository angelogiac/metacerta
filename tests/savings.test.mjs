import assert from "node:assert/strict";
import test from "node:test";
import { addContribution, calculateSavings } from "../src/lib/savings.ts";

const today = new Date("2026-12-22T15:00:00Z");
const max = Number.MAX_SAFE_INTEGER;

for (const [label, target, payments, deadline, status, months, remaining, monthly] of [
  ["12 meses sem aporte", 1200000, [], "2027-12-22", "scheduled", 12, 1200000, 100000],
  ["10 meses com aportes", 1000000, [150000, 50000], "2027-10-01", "scheduled", 10, 800000, 80000],
  ["arredonda para cima", 100, [], "2027-03-01", "scheduled", 3, 100, 34],
  ["no mês atual", 300, [50], "2026-12-31", "thisMonth", 1, 250, 250],
  ["vence hoje", 300, [100], "2026-12-22", "today", 1, 200, 200],
  ["prazo expirado", 300, [20], "2026-12-21", "expired", 0, 280, null],
  ["atingida mesmo após o prazo", 300, [300], "2026-12-21", "completed", 0, 0, 0],
  ["acima do objetivo", 300, [301], "2027-01-01", "completed", 0, 0, 0],
  ["dezembro para janeiro", 300, [], "2027-01-01", "scheduled", 1, 300, 300],
  ["ano bissexto", 1400, [], "2028-02-29", "scheduled", 14, 1400, 100],
  ["limite seguro", max, [], "2027-03-01", "scheduled", 3, max, 3002399751580331],
  ["soma além do limite seguro", max, [max, 2], "2027-01-01", "completed", 0, 0, 0],
]) {
  test(label, () => {
    const saved = payments.reduce(addContribution, 0n);
    const goal = { target_amount_cents: target, deadline };
    assert.deepEqual(calculateSavings(goal, saved, today), {
      saved: payments.reduce((sum, value) => sum + BigInt(value), 0n),
      status, months, remaining, monthly,
    });
  });
}

test("meia-noite em São Paulo no fim de fevereiro bissexto", () => {
  const goal = { target_amount_cents: 100, deadline: "2028-02-29" };
  const at = iso => calculateSavings(goal, undefined, new Date(iso)).status;
  assert.equal(at("2028-03-01T02:59:59Z"), "today");
  assert.equal(at("2028-03-01T03:00:00Z"), "expired");
});
