"use server";

import { after } from "next/server";
import { isVisitId } from "../../../lib/analytics";
import { recordConversion } from "../../../lib/supabase/conversions";
import { revalidatePath } from "next/cache";
import { validateGoal } from "../../../lib/goals";
import { authenticatedClient } from "../../../lib/supabase/goals";

export async function createGoal(form: FormData, visit?: string | null) {
  const result = validateGoal(form);
  if (!result.data) return { error: result.error };
  const client = await authenticatedClient();
  if (!client) return { error: "Sessão indisponível. Recarregue a página." };

  const { data, error } = await client.from("goals")
    .insert(result.data).select("id").single();
  if (error) return { error: "Não foi possível salvar a meta. Confira o painel antes de tentar novamente." };

  if (isVisitId(visit)) {
    after(async () => {
      await recordConversion(client, data.id, visit);
    });
  }

  revalidatePath("/dashboard");
  return { id: String(data.id) };
}
