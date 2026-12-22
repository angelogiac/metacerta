import test from "node:test";
import assert from "node:assert/strict";
import { validateContribution, formatAmount, brazilDate } from "../src/lib/goals.ts";
import { addContribution, calculateSavings } from "../src/lib/savings.ts";

const now = new Date("2027-01-01T02:30:00Z");
const goal = { target_amount_cents: 1000000, deadline: "2027-10-31" };

function validate(fields = {}) {
  const form = new FormData();
  const inputs = { amount: "2.000,00", occurred_on: "2026-12-31", description: " Teste ", ...fields };
  for (const [name, value] of Object.entries(inputs)) form.set(name, value);
  return validateContribution(form, now);
}

test("aporte válido no dia de São Paulo, sem campos extras", () => {
  assert.equal(brazilDate(now), "2026-12-31");
  assert.deepEqual(validate({ user_id: "x", goal_id: "y" }).data, {
    amount_cents: 200000, description: "Teste", occurred_on: "2026-12-31",
  });
});

test("um centavo em data passada válida", () => {
  assert.equal(validate({ amount: "0,01", occurred_on: "2024-02-29" }).data.amount_cents, 1);
});

for (const amount of ["", "0", "-10", "1,234", "90.071.992.547.409,92"]) {
  test(`rejeita valor "${amount}"`, () => assert.equal(validate({ amount }).field, "amount"));
}

test("descrição em branco vira null", () => {
  assert.equal(validate({ description: " " }).data.description, null);
});

test("limite da descrição", () => {
  assert.ok(validate({ description: "x".repeat(200) }).data);
  assert.equal(validate({ description: "x".repeat(201) }).field, "description");
});

for (const occurred_on of ["", "2026-02-29", "2027-01-01", "0000-01-01"]) {
  test(`rejeita data "${occurred_on}"`, () => assert.equal(validate({ occurred_on }).field, "occurred_on"));
}

test("aporte de R$ 2.000 reduz a parcela de R$ 1.000 para R$ 800", () => {
  assert.equal(calculateSavings(goal, 0n, now).monthly, 100000);
  const saved = addContribution(0n, validate().data.amount_cents);
  const result = calculateSavings(goal, saved, now);
  assert.equal(result.remaining, 800000);
  assert.equal(result.monthly, 80000);
});

for (const amount of ["10000", "10001"]) {
  test(`atinge ou ultrapassa o objetivo com ${amount}`, () => {
    const saved = addContribution(0n, validate({ amount }).data.amount_cents);
    const result = calculateSavings(goal, saved, now);
    assert.equal(result.status, "completed");
    assert.equal(result.remaining, 0);
    assert.equal(result.monthly, 0);
  });
}

test("saldo acima do limite seguro conserva os centavos", () => {
  assert.equal(formatAmount(addContribution(9007199254740991n, 2)), "90.071.992.547.409,93");
});
