import { notFound } from "next/navigation";
import { GoalCard } from "../../../components/goals/GoalCard";
import { readGoals } from "../../../lib/supabase/goals";

export const metadata = { title: "Detalhes da meta" };

export default async function GoalDetails({ params }: PageProps<"/metas/[id]">) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) notFound();
  const goals = await readGoals(id);
  if (!goals) return <p role="alert">Não foi possível consultar a meta. Recarregue a página.</p>;
  if (!goals.length) notFound();

  return (
    <>
      <GoalCard goal={goals[0]} detail />
      <p className="mt-5 text-sm text-muted">Aportes, histórico e atualização do progresso estarão disponíveis em breve.</p>
    </>
  );
}
