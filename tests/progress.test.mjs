import assert from "node:assert/strict";
import test from "node:test";
import { calculateProgress, calculateSavings } from "../src/lib/savings.ts";

const max = Number.MAX_SAFE_INTEGER;

for (const [saved, target, percent, excess = 0n] of [
  [0n, 1000000, 0],
  [250000n, 1000000, 25],
  [500000n, 1000000, 50],
  [2025000n, 3500000, 57.86],
  [1000000n, 1000000, 100],
  [1200000n, 1000000, 100, 200000n],
  [999999n, 1000000, 99.99],
  [BigInt(max - 1), max, 99.99],
  [BigInt(max) + 2n, max, 100, 2n],
]) {
  test(`${saved} de ${target} centavos resulta em ${percent}%`, () => {
    assert.deepEqual(calculateProgress(saved, target), { percent, excess });
  });
}

test("rejeita objetivo inválido e saldo negativo", () => {
  for (const target of [0, -1, NaN, Infinity, 1.5, max + 1]) {
    assert.throws(() => calculateProgress(1n, target), RangeError);
  }
  assert.throws(() => calculateProgress(-1n, 100), {
    name: "RangeError", message: "Valores inválidos para o progresso",
  });
});

for (const [saved, status, percent, monthly] of [
  [25n, "expired", 25, null],
  [100n, "completed", 100, 0],
]) {
  test(`após o prazo mantém ${percent}% e estado ${status}`, () => {
    const goal = { target_amount_cents: 100, deadline: "2026-01-01" };
    const result = calculateSavings(goal, saved, new Date("2026-01-02T12:00Z"));
    assert.equal(result.status, status);
    assert.equal(result.monthly, monthly);
    assert.equal(calculateProgress(result.saved, goal.target_amount_cents).percent, percent);
  });
}
