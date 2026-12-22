"use server";

import { revalidatePath } from "next/cache";
import { validateGoal } from "../../../lib/goals";
import { authenticatedClient } from "../../../lib/supabase/goals";

export async function createGoal(form: FormData) {
  const result = validateGoal(form);
  if (!result.data) return { error: result.error };
  const client = await authenticatedClient();
  if (!client) return { error: "Sessão indisponível. Recarregue a página." };

  const { data, error } = await client.from("goals")
    .insert(result.data).select("id").single();
  if (error) return { error: "Não foi possível salvar a meta. Confira o painel antes de tentar novamente." };

  revalidatePath("/dashboard");
  return { id: String(data.id) };
}
