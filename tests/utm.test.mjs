import assert from "node:assert/strict";
import test from "node:test";
import { captureFirstTouch, firstTouchKey, parseFirstTouch, readFirstTouch } from "../src/lib/utm.ts";

const direct = { kind: "direct", utms: {} };
function tab() {
  const data = new Map();
  return { sessionStorage: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  } };
}

test("captura apenas as cinco UTMs, normaliza espaços e preserva acentos", () => {
  const query = "?utm_source=instagram&utm_medium=social&utm_campaign=metas2027&utm_content=A%26B&utm_term=++cafe%CC%81+++especial+&email=privado&token=123";
  assert.deepEqual(parseFirstTouch(query), { kind: "campaign", utms: {
    utm_source: "instagram", utm_medium: "social", utm_campaign: "metas2027",
    utm_content: "A&B", utm_term: "café especial",
  } });
});

test("ignora todas as ocorrências de um campo duplicado e mantém os demais", () => {
  assert.deepEqual(parseFirstTouch("?utm_source=a&utm_source=b&utm_medium=email&utm_term=+").utms, { utm_medium: "email" });
});

test("tráfego direto sem parâmetros válidos", () => {
  for (const value of ["", " ", "<script>", "%ZZ", "a@b.com", "https://x.test", "11999999999", "Bearer abc", "x".repeat(101)]) {
    assert.deepEqual(parseFirstTouch("?utm_term=" + encodeURIComponent(value)), direct);
  }
  assert.deepEqual(parseFirstTouch("?utm_source=%FF&ref=abc"), direct);
  assert.equal(parseFirstTouch("?utm_term=" + "a".repeat(100)).utms.utm_term.length, 100);
});

test("primeira entrada prevalece mesmo quando direta e não mistura campanhas", () => {
  for (const first of ["", "?utm_content=link"]) {
    const browser = tab();
    const expected = parseFirstTouch(first);
    captureFirstTouch(first, browser);
    assert.deepEqual(captureFirstTouch("?utm_source=outra", browser), expected);
    assert.deepEqual(captureFirstTouch("", browser), expected);
    assert.deepEqual(readFirstTouch(browser.sessionStorage), expected);
  }
});

test("revalida o JSON e descarta campos desconhecidos", () => {
  const browser = tab();
  browser.sessionStorage.setItem(firstTouchKey, "{");
  assert.deepEqual(captureFirstTouch("", browser), direct);
  browser.sessionStorage.setItem(firstTouchKey, JSON.stringify({ kind: "campaign", utms: { utm_term: "abc", token: "xyz" } }));
  assert.deepEqual(readFirstTouch(browser.sessionStorage).utms, { utm_term: "abc" });
});

test("falhas de acesso, leitura ou gravação não interrompem a captura", () => {
  function blocked() { throw new Error("blocked"); }
  for (const browser of [
    { get sessionStorage() { return blocked(); } },
    { sessionStorage: { getItem: blocked } },
    { sessionStorage: { getItem: () => null, setItem: blocked } },
  ]) assert.equal(captureFirstTouch("", browser), null);
});
