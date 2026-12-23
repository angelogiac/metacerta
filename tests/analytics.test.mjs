import test from "node:test";
import assert from "node:assert/strict";
import { channels, isVisitId, visitId, totals, rate } from "../src/lib/analytics.ts";
import { validateUtms } from "../src/lib/utm.ts";
import { recordConversion } from "../src/lib/supabase/conversions.ts";

test("cinco visitas, duas convertidas e três metas resultam em 40%", () => {
  const counts = totals([
    { channel: "Instagram", visits: 3, converted: 1, goals: 2 },
    { channel: "Direto", visits: 2, converted: 1, goals: 1 },
  ]);
  assert.deepEqual(counts, { visits: 5, converted: 2, goals: 3 });
  assert.equal(rate(counts), "40%");
  assert.equal(rate(totals([])), "0%");
  assert.equal(channels.includes("texto livre"), false);
});

test("o cadastro apenas lê o UUID e recargas reutilizam a visita", t => {
  const values = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  });
  assert.equal(visitId(), null);
  const id = visitId(true);
  assert.ok(isVisitId(id));
  assert.equal(visitId(true), id);
  assert.equal(visitId(), id);
  values.clear();
  // O Chrome não expõe randomUUID em HTTP pelo IP da rede local.
  const descriptor = Object.getOwnPropertyDescriptor(crypto, "randomUUID");
  Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
  t.after(() => {
    if (descriptor) Object.defineProperty(crypto, "randomUUID", descriptor);
    else delete crypto.randomUUID;
  });
  const localId = visitId(true);
  assert.ok(isVisitId(localId));
  assert.notEqual(localId, id);
  assert.equal(visitId(), localId);
  assert.equal(visitId(true), localId);
  assert.equal(isVisitId("00000000-0000-0000-0000-000000000000"), false);
});

test("revalidação aceita tráfego direto e rejeita valores privados ou inválidos", () => {
  assert.deepEqual(validateUtms({}), {});
  assert.deepEqual(validateUtms({ utm_source: "  Google " }), { utm_source: "Google" });
  for (const value of [null, [], { token: "abc" }, { utm_term: "a@b.com" }, { utm_content: 1 }]) {
    assert.equal(validateUtms(value), null);
  }
});

test("repete apenas a conversão se a visita ainda não chegou", async () => {
  const calls = [];
  const client = { rpc(name, args) {
    calls.push([name, args]);
    return { abortSignal: () => ({ data: calls.length === 2 }) };
  } };
  assert.equal(await recordConversion(client, "goal", "visit"), true);
  assert.deepEqual(calls, Array(2).fill(["record_conversion", { p_goal: "goal", p_visit: "visit" }]));
});

test("falha de analytics é limitada e não propaga erro", async () => {
  let n = 0;
  const client = { rpc() { n++; throw new Error("offline"); } };
  assert.equal(await recordConversion(client, "goal", "visit"), false);
  assert.equal(n, 3);
});
