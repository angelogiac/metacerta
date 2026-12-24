import { redirect } from "next/navigation";
import { permanent, greeting } from "./session";
import { cache } from "react";
import { createClient } from "./server";
import { addContribution, calculateSavings } from "../savings";
import { historyPage, readSnapshot } from "./transactions";

const requestClient = cache(createClient);

const session = cache(async () => {
  try {
    const client = await requestClient();
    const { data, error } = await client.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError" && error.status !== 401 && error.status !== 403)
      return "unavailable" as const;
    const user = data.user;
    if (!user || !permanent(user)) return null;
    return { client, scope: user.id, welcome: greeting(user.user_metadata?.full_name) };
  } catch {
    return "unavailable" as const;
  }
});

export async function authenticatedClient() {
  const identity = await session();
  return identity && identity !== "unavailable" ? identity.client : null;
}

export async function financialPage() {
  const identity = await session();
  if (!identity) redirect("/conta");
  return identity === "unavailable" ? null : identity;
}

export async function readPortfolio(id?: string, page = 1) {
  // Só antecipamos a leitura com JWT verificado e RLS. A resposta continua
  // condicionada à validação remota da conta na mesma requisição.
  const client = await requestClient();
  const claims = await client.auth.getClaims().then(result => result.data?.claims).catch(() => null);
  const pending = claims?.is_anonymous === false
    ? readSnapshot(client, id, page).catch(() => null)
    : null;
  const identity = await financialPage();
  if (!identity || (claims && claims.sub !== identity.scope)) return null;
  try {
    const rows = await (pending ?? readSnapshot(identity.client, id, page));
    if (!rows) return null;
    const now = new Date();
    let result: ReturnType<typeof historyPage> = null;
    const goals = rows.map(({ entries, totals, history, ...goal }) => {
      if (id) result = historyPage(history, totals[0].count, page);
      let saved = BigInt(0);
      for (const { amount_cents } of entries) {
        saved = addContribution(saved, amount_cents);
      }
      return { ...goal, savings: calculateSavings(goal, saved, now) };
    });
    return {
      scope: identity.scope,
      welcome: identity.welcome,
      goals,
      history: result,
    };
  } catch {
    return null;
  }
}
