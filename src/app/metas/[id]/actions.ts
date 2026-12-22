"use server";

import { revalidatePath } from "next/cache";
import { isGoalId, validateContribution } from "../../../lib/goals";
import { authenticatedClient } from "../../../lib/supabase/goals";

export async function registerContribution(goalId: string, form: FormData) {
  const unavailable = "Meta indisponível para esta sessão.";
  if (typeof goalId !== "string" || !isGoalId(goalId)) return { error: unavailable };

  const result = validateContribution(form);
  if (!result.data) return { error: result.error };
  const client = await authenticatedClient();
  if (!client) return { error: "Sessão indisponível. Recarregue a página." };

  // A política de INSERT verifica a meta e seu proprietário na própria gravação.
  const { data, error } = await client.from("transactions")
    .insert({ goal_id: goalId, ...result.data })
    .select("id").single().retry(false);

  if (error?.code === "42501" || error?.code === "23503") return { error: unavailable };
  if (error || !data?.id) {
    return { error: "Não foi possível confirmar o aporte. Confira o saldo antes de tentar novamente." };
  }

  revalidatePath(`/metas/${goalId}`);
  revalidatePath("/dashboard");
  return { success: true };
}
