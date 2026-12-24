import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { historyPage, readSnapshot } from "../src/lib/supabase/transactions.ts";

const goal = crypto.randomUUID();
const entry = { amount_cents: 100 };
function clientWith(fetch) {
  return createClient("https://example.invalid", "test", { global: { fetch } });
}
function response(count, entries, history) {
  return Response.json([{ id: goal, totals: [{ count }], entries, history }], {
    headers: { "Content-Range": "0-0/1" },
  });
}

test("segunda página mantém contagem e ordenação em uma única consulta", async () => {
  let calls = 0;
  const client = clientWith(async url => {
    calls++;
    const params = new URL(url).searchParams;
    assert.equal(params.get("id"), "eq." + goal);
    assert.match(params.get("select"), /entries:transactions\(amount_cents\)/);
    assert.match(params.get("select"), /history:transactions\(id,amount_cents,description,occurred_on\)/);
    assert.equal(params.get("history.order"), "occurred_on.desc,created_at.desc,id.desc");
    assert.equal(params.get("history.offset"), "10");
    assert.equal(params.get("history.limit"), "10");
    return response(11, Array(11).fill(entry), [{ id: "last" }]);
  });
  const [row] = await readSnapshot(client, goal, 2);
  const result = historyPage(row.history, row.totals[0].count, 2);
  assert.equal(calls, 1);
  assert.equal(result.pages, 2);
  assert.equal(result.count, 11);
  assert.equal(result.items[0].id, "last");
});

test("erro da API e página incompleta não viram histórico vazio", async () => {
  const client = clientWith(async () => Response.json({ message: "denied" }, { status: 403 }));
  await assert.rejects(readSnapshot(client, goal, 2));
  assert.equal(historyPage([], 11, 2), null);
  assert.equal(historyPage([], 10, 2).outOfRange, true);
  assert.equal(historyPage([], 0, 1).count, 0);
});

test("painel completa saldos limitados pela API sem buscar descrições", async () => {
  const client = clientWith(async url => {
    const { pathname, searchParams } = new URL(url);
    assert.doesNotMatch(searchParams.get("select"), /description|occurred_on/);
    if (pathname.endsWith("/goals")) {
      assert.equal(searchParams.get("entries.order"), "id.asc");
      return response(2, [entry]);
    }
    assert.equal(searchParams.get("goal_id"), "eq." + goal);
    assert.equal(searchParams.get("offset"), "1");
    return Response.json([entry], { headers: { "Content-Range": "1-1/2" } });
  });
  assert.equal((await readSnapshot(client))[0].entries.length, 2);
});

test("saldo parcial não é aceito se a contagem mudar durante a leitura", async () => {
  const client = clientWith(async url => new URL(url).pathname.endsWith("/goals")
    ? response(2, [entry])
    : Response.json([], { headers: { "Content-Range": "*/1" } }));
  await assert.rejects(readSnapshot(client), /incompleta/);
});
