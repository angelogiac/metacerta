import assert from "node:assert/strict";
import test from "node:test";
import { formatAmount, parseAmount, validateGoal } from "../src/lib/goals.ts";

function validate(fields = {}) {
  const form = new FormData();
  const values = {
    name: "  Viagem  ", amount: "1.000,05", category: "travel",
    timezone: "America/Sao_Paulo", deadline: "2028-02-29", ...fields,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return validateGoal(form, new Date("2028-02-29T01:00:00Z"));
}

test("conversão exata e limites monetários", () => {
  for (const cents of [1, 10, 100, 1000005, Number.MAX_SAFE_INTEGER]) {
    assert.equal(parseAmount(formatAmount(cents)), cents);
  }
  for (const value of ["", "0", "-1", "1e5", "12.34", "2,001", "90.071.992.547.409,92"]) {
    assert.equal(parseAmount(value), null);
  }
});

test("só os campos permitidos vão para o banco", () => {
  assert.deepEqual(validate({ user_id: "outro" }).data, {
    name: "Viagem", category: "travel", target_amount_cents: 100005, deadline: "2028-02-29",
  });
  for (const name of [" ", "\u200b", "Meta\u0001", "a".repeat(81)]) assert.equal(validate({ name }).field, "name");
  assert.equal(validate({ category: "constructor" }).field, "category");
});

test("prazo válido no calendário local, incluindo ano bissexto", () => {
  assert.ok(validate().data);
  assert.equal(validate({ timezone: "UTC" }).field, "deadline");
  assert.ok(validate({ timezone: "invalido" }).error);
  for (const deadline of ["", "2028-02-28", "2029-02-29", "2028-04-31"]) {
    assert.equal(validate({ deadline }).field, "deadline");
  }
});
