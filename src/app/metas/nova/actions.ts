"use server";

import { after } from "next/server";
import { isVisitId } from "../../../lib/analytics";
import { analyticsWriter } from "../../../lib/supabase/analytics-writer";
import { recordConversion } from "../../../lib/supabase/conversions";
import { revalidatePath } from "next/cache";
import { appearance, validateGoal } from "../../../lib/goals";
import { authenticatedClient } from "../../../lib/supabase/goals";

export async function createGoal(form: FormData, visit?: string | null) {
  const result = validateGoal(form);
  if (!result.data) return { error: result.error };
  const style = appearance(form);
  if (!style) return { error: "Confira a prioridade, o ícone e a cor da meta." };
  const client = await authenticatedClient();
  if (!client) return { error: "Não foi possível verificar sua conta. Recarregue a página e entre novamente se necessário." };

  const { data, error } = await client.from("goals")
    .insert({ ...result.data, ...style }).select("id,user_id").single().retry(false);
  if (error || !data?.id) return { error: "Não foi possível confirmar a meta. Confira o painel antes de tentar novamente." };

  if (isVisitId(visit)) {
    const writer = await analyticsWriter(visit).catch(() => null);
    if (writer) after(async () => {
      const recorded = await recordConversion(writer.client, {
        p_goal: data.id, p_visit: visit, p_owner: data.user_id, ...writer.proof,
      });
      if (!recorded) console.warn("Conversão não confirmada após as tentativas de registro.");
    });
  }

  revalidatePath("/dashboard");
  return { id: String(data.id) };
}
