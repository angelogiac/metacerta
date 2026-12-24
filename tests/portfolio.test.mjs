import test from "node:test";
import assert from "node:assert/strict";
import { appearance } from "../src/lib/goals.ts";
import { calculateSavings } from "../src/lib/savings.ts";
import { defaults, organize, overview } from "../src/lib/portfolio.ts";

const today = "2026-12-23";
function row(name, deadline, target, saved, priority = 2, favorite = false) {
  const goal = { name, deadline, target_amount_cents: target, priority, favorite, category: "travel" };
  return { ...goal, savings: calculateSavings(goal, BigInt(saved), new Date(today + "T12:00:00Z")) };
}
const data = [
  row("Água", "2026-12-01", 100000, 30000, 3),
  row("B", "2027-01-22", 500000, 500000),
  row("C", "2027-03-23", 5000001, 10000, 1, true),
  row("D", "2028-03-24", 5000000, 2500000),
];
function names(fields) {
  return organize(data, { ...defaults, ...fields }, today)
    .rows.map((g) => g.name)
    .join("");
}
test("prazos inclusivos e virada de ano", () => {
  for (const [date, expected] of Object.entries({
    month: "Água",
    year: "Água",
    next: "CB",
    d30: "B",
    d90: "CB",
  }))
    assert.equal(names({ date }), expected);
  assert.equal(names({ date: "specific", year: "2028" }), "D");
  assert.equal(names({ date: "range", from: "2027-01-22", to: "2027-03-23" }), "CB");
});
test("ordens, desempate estável e percentuais", () => {
  const result = {
    favorite: "CÁguaBD",
    priority: "ÁguaBDC",
    deadline: "ÁguaBCD",
    newest: "ÁguaBCD",
    oldest: "DCBÁgua",
    largest: "CDBÁgua",
    smallest: "ÁguaBDC",
    advanced: "BDÁguaC",
    beginning: "CÁguaDB",
    name: "ÁguaBCD",
  };
  for (const [sort, expected] of Object.entries(result)) assert.equal(names({ sort }), expected, sort);
  assert.equal(names({ low: "30", high: "50" }), "ÁguaD");
});
test("limites em centavos, situação e combinação", () => {
  assert.equal(names({ amount: "a1000" }), "Água");
  assert.equal(names({ amount: "a5000" }), "ÁguaB");
  assert.equal(names({ amount: "a10000" }), "ÁguaB");
  assert.equal(names({ amount: "a50000" }), "ÁguaBD");
  assert.equal(names({ amount: "above", favorite: "1", priority: "1", status: "active" }), "C");
  assert.equal(names({ amount: "range", min: "50.000,01", max: "50000,01" }), "C");
  assert.equal(names({ q: " AGua ", category: "travel", status: "expired" }), "Água");
  assert.equal(names({ status: "completed" }), "B");
  for (const f of [
    { low: "101" },
    { low: "50", high: "49" },
    { amount: "range", min: "2", max: "1" },
    { date: "range", from: "2026-02-30", to: "2028-01-01" },
  ])
    assert.ok(organize(data, { ...defaults, ...f }, today).error);
});
test("busca além da página 1000 e totais globais", () => {
  const many = [...Array(1200).fill(data[1]), data[0]];
  const before = overview(many);
  assert.equal(organize(many, { ...defaults, q: "agua" }, today).rows.length, 1);
  assert.deepEqual(overview(many), before);
  assert.equal(before.monthly, 0n);
  assert.equal(before.saved, 600030000n);
  assert.equal(before.remaining, 70000n);
  assert.equal(overview(data).open.length, 2);
});
test("personalização validada por lista permitida", () => {
  const form = new FormData();
  assert.equal(appearance(form).priority, 2);
  for (const field of ["icon", "color", "priority"]) {
    form.set(field, "__proto__");
    assert.equal(appearance(form), null);
    form.delete(field);
  }
});

test("marcos são corrigidos com o saldo, sem arredondar para cima", () => {
  const goal = saved => row("Reserva", "2028-06-10", 100000, saved);
  const earned = (...goals) => overview(goals).milestones.filter(([,yes])=>yes).length;
  assert.equal(earned(), 0);
  assert.equal(earned(goal(0)), 1);
  assert.equal(earned(goal(24999)), 2);
  assert.equal(earned(goal(25000)), 3);
  assert.equal(earned(goal(75000)), 5);
  assert.equal(earned(goal(100000), goal(110000), goal(100000)), 7);
  assert.equal(earned(goal(50000)), 4);
});
