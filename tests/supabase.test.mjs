import assert from "node:assert/strict";
import test from "node:test";
import { createServerClient } from "@supabase/ssr";
import { ensureSession } from "../src/lib/supabase/session.ts";
import { brazilDate } from "../src/lib/goals.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

test("Supabase Auth responde", async () => {
  const response = await fetch(url + "/auth/v1/settings", { headers: { apikey: key } });
  assert.equal(response.status, 200);
  const settings = await response.json();
  console.log("Login anônimo habilitado?", settings.external.anonymous_users);
});

function visitor() {
  const jar = new Map();
  return () => createServerClient(url, key, {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll(values) {
        for (const { name, value } of values) {
          if (value) jar.set(name, value);
          else jar.delete(name);
        }
      },
    },
  });
}

async function ok(request) {
  const { data, error } = await request;
  assert.ifError(error);
  return data;
}

async function checkAnalytics(client) {
  for (const table of ["visits", "conversions"]) {
    const { error } = await client.schema("metacerta_private").from(table).select("*").limit(0);
    console.log(table, error?.code);
    assert.ok(["PGRST106", "42501"].includes(error?.code));
  }
}

test("Sem sessão, tabelas financeiras e analytics estão bloqueadas", async () => {
  const guest = visitor()();
  for (const table of ["goals", "transactions"]) {
    const { error } = await guest.from(table).select("id").limit(0);
    assert.equal(error?.code, "42501");
  }
  await checkAnalytics(guest);
});

test("Sessões, integridade e isolamento financeiro", {
  skip: !process.argv.includes("--write"),
}, async (t) => {
  const first = visitor();
  const a = first();
  const b = visitor()();
  await ensureSession(a);
  const { user } = await ok(a.auth.getUser());
  console.log("Conta de teste A", user.id);
  assert.equal(user.is_anonymous, true);
  const nextRequest = first();
  await ensureSession(nextRequest);
  assert.equal((await ok(nextRequest.auth.getUser())).user.id, user.id);
  await ensureSession(b);
  const { user: second } = await ok(b.auth.getUser());
  console.log("Conta de teste B", second.id);
  assert.equal(second.is_anonymous, true);
  assert.notEqual(second.id, user.id);
  await checkAnalytics(a);

  const goal = {
    name: `Teste MC6 ${crypto.randomUUID()}`, category: "Teste", deadline: "2099-01-01",
    target_amount_cents: 10000,
  };
  t.after(async () => {
    // O cliente A tem uma identidade nova exclusiva deste teste.
    await ok(a.from("goals").delete().eq("user_id", user.id).eq("name", goal.name));
    for (const table of ["goals", "transactions"]) {
      const { count, error } = await a.from(table).select("id", { count: "exact", head: true });
      assert.ifError(error);
      console.log(table, "visíveis após limpeza", count);
      assert.equal(count, 0);
    }
  });

  const saved = await ok(a.from("goals").insert(goal).select().single());
  assert.equal(saved.user_id, user.id);
  const read = await ok(a.from("goals").select().eq("id", saved.id).single());
  assert.equal(read.target_amount_cents, 10000);
  const entry = { goal_id: saved.id, amount_cents: 500 };
  const tx = await ok(a.from("transactions").insert(entry).select().single());
  assert.equal(tx.goal_id, saved.id);
  assert.equal(tx.occurred_on, brazilDate(new Date(tx.created_at)));
  const past = { ...entry, occurred_on: "2020-02-29", description: "Teste retroativo MC6" };
  const retroactive = await ok(a.from("transactions").insert(past).select().single());
  assert.equal(retroactive.occurred_on, past.occurred_on);
  assert.notEqual(brazilDate(new Date(retroactive.created_at)), past.occurred_on);
  const future = await a.from("transactions").insert({ ...entry, occurred_on: "9999-12-31" });
  assert.equal(future.error?.code, "23514");
  assert.equal((await b.from("transactions").insert(past)).error?.code, "42501");

  for (const value of [-1, 0, Number.MAX_SAFE_INTEGER + 1]) {
    const invalid = await a.from("goals").insert({ ...goal, target_amount_cents: value });
    assert.equal(invalid.error?.code, "23514");
    const bad = await a.from("transactions").insert({ ...entry, amount_cents: value });
    assert.equal(bad.error?.code, "23514");
  }
  const missing = await a.from("transactions").insert({ ...entry, goal_id: crypto.randomUUID() });
  console.log("Meta inexistente", missing.error?.code);
  assert.ok(["42501", "23503"].includes(missing.error?.code));
  assert.equal((await b.from("transactions").insert(entry)).error?.code, "42501");
  for (const [table, id, change] of [
    ["goals", saved.id, { name: "Outro" }],
    ["transactions", tx.id, { amount_cents: 300 }],
  ]) {
    assert.deepEqual(await ok(b.from(table).select().eq("id", id)), []);
    assert.deepEqual(await ok(b.from(table).update(change).eq("id", id).select()), []);
    assert.deepEqual(await ok(b.from(table).delete().eq("id", id).select()), []);
    const original = await ok(a.from(table).select().eq("id", id).single());
    assert.deepEqual(original, table === "goals" ? saved : tx);
  }
  await ok(a.from("goals").delete().eq("id", saved.id));
  assert.deepEqual(await ok(a.from("goals").select().eq("id", saved.id)), []);
});
