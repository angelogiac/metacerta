"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { appearance, isGoalId, validateGoal, validateContribution } from "../../../lib/goals";
import { authenticatedClient } from "../../../lib/supabase/goals";

export async function registerContribution(goalId: string, form: FormData) {
  const unavailable = "Não foi possível acessar esta meta. Volte ao painel e confira se ela ainda aparece.";
  if (typeof goalId !== "string" || !isGoalId(goalId)) return { error: unavailable };

  const request_id = String(form.get("request_id"));
  if (!isGoalId(request_id)) return { error: unavailable };
  const result = validateContribution(form);
  if (!result.data) return { error: result.error };
  const client = await authenticatedClient();
  if (!client) return { error: "Não foi possível verificar sua conta. Recarregue a página e entre novamente se necessário." };

  // A política de INSERT verifica a meta e seu proprietário na própria gravação.
  const entry = { goal_id: goalId, ...result.data };
  const { data, error } = await client
    .from("transactions")
    .insert({ ...entry, request_id })
    .select("id")
    .single()
    .retry(false);
  if (error?.code === "23505") return { error: "Este envio já foi registrado. Confira o histórico." };

  if (error?.code === "42501" || error?.code === "23503") return { error: unavailable };
  if (error || !data?.id) {
    return { error: "Não foi possível confirmar o aporte. Confira o saldo antes de tentar novamente." };
  }

  revalidatePath(`/metas/${goalId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function changeGoal(id: string, action: "edit" | "remove" | "favorite", form: FormData) {
  const error = "Não foi possível alterar a meta. Atualize a página e confira os dados.";
  if (typeof id !== "string" || !isGoalId(id) || !(form instanceof FormData)) return { error };
  const client = await authenticatedClient();
  if (!client) return { error };
  const table = client.from("goals");
  const version = form.get("version");
  const deadline = form.get("previousDeadline");
  if (typeof version !== "string" || !version || typeof deadline !== "string") return { error };
  let query;
  if (action === "remove" && form.get("confirm") === id) query = table.delete();
  else if (action === "favorite") query = table.update({ favorite: form.get("favorite") === "on" });
  else if (action === "edit") {
    const result = validateGoal(form, new Date(), deadline);
    const style = appearance(form);
    if (!result.data || !style) return { error: result.error ?? error };
    query = table.update({ ...result.data, ...style });
  } else return { error };
  const result = await query
    .eq("id", id)
    .eq("updated_at", version)
    .eq("deadline", deadline)
    .select("id")
    .single()
    .retry(false);
  if (!result.data) return { error };
  revalidatePath("/dashboard");
  revalidatePath("/metas/" + id);
  if (action === "remove") redirect("/dashboard");
  return { id };
}

export async function changeContribution(goal: string, id: string, form: FormData) {
  if (
    ![goal, id].every((value) => typeof value === "string" && isGoalId(value)) ||
    !(form instanceof FormData)
  )
    return "Não foi possível identificar o aporte. Atualize o histórico e tente novamente.";
  const client = await authenticatedClient();
  if (!client) return "Não foi possível verificar sua conta. Recarregue a página.";
  const result = validateContribution(form);
  const remove = form.get("confirm") === id;
  if (!remove && !result.data) return result.error;
  const table = client.from("transactions");
  const query = remove ? table.delete() : table.update(result.data!);
  const { data } = await query.eq("id", id).eq("goal_id", goal).select("id").single().retry(false);
  if (!data) return "Não foi possível alterar este aporte. Atualize o histórico.";
  revalidatePath("/dashboard");
  revalidatePath("/metas/" + goal);
  return "";
}
