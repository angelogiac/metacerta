import { QueryError } from "../../../components/ui/QueryError";
import { TransactionHistory } from "../../../components/goals/TransactionHistory";
import { notFound } from "next/navigation";
import { GoalCard } from "../../../components/goals/GoalCard";
import { readGoals } from "../../../lib/supabase/goals";
import { isGoalId } from "../../../lib/goals";
import { ContributionForm } from "../../../components/goals/ContributionForm";

export const metadata = { title: "Detalhes da meta" };

export default async function GoalDetails({ params, searchParams }: PageProps<"/metas/[id]">) {
  const { id } = await params;
  if (!isGoalId(id)) notFound();
  const goals = await readGoals(id);
  if (!goals) return <QueryError title="Detalhes da meta" message="Não foi possível consultar a meta." />;
  if (!goals.length) notFound();

  const { pagina } = await searchParams;
  return (
    <>
      <GoalCard goal={goals[0]} detail />
      <ContributionForm key={id} goalId={id} />
      <TransactionHistory goalId={id} pageParam={pagina} />
    </>
  );
}
