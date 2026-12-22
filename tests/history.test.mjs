import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { readTransactions } from "../src/lib/supabase/transactions.ts";

const goal = crypto.randomUUID();

function clientWith(response) {
  return createClient("https://example.invalid", "test", {
    global: { fetch: async url => {
      const params = new URL(url).searchParams;
      assert.equal(params.get("goal_id"), "eq." + goal);
      assert.equal(params.get("order"), "occurred_on.desc,created_at.desc,id.desc");
      assert.equal(params.get("offset"), "10");
      assert.equal(params.get("limit"), "10");
      return response;
    } },
  });
}

test("segunda página mantém contagem e ordenação", async () => {
  const response = Response.json([{ id: "last" }], { headers: { "Content-Range": "10-10/11" } });
  const result = await readTransactions(clientWith(response), goal, 2);
  assert.equal(result.pages, 2);
  assert.equal(result.count, 11);
  assert.equal(result.items[0].id, "last");
});

test("erro da API e página incompleta não viram histórico vazio", async () => {
  for (const response of [
    Response.json({ message: "denied" }, { status: 403 }),
    Response.json([], { headers: { "Content-Range": "*/11" } }),
  ]) {
    assert.equal(await readTransactions(clientWith(response), goal, 2), null);
  }
});
