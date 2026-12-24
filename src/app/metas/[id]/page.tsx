import { QueryError } from "../../../components/ui/QueryError";
import { TransactionHistory } from "../../../components/goals/TransactionHistory";
import { notFound } from "next/navigation";
import { GoalCard } from "../../../components/goals/GoalCard";
import { Manage } from "../../../components/goals/Manage";
import { readPortfolio } from "../../../lib/supabase/goals";
import { isGoalId } from "../../../lib/goals";
import { ContributionForm } from "../../../components/goals/ContributionForm";

export const metadata = { title: "Detalhes da meta" };

export default async function GoalDetails({ params, searchParams }: PageProps<"/metas/[id]">) {
  const { id } = await params;
  if (!isGoalId(id)) notFound();
  const { pagina } = await searchParams;
  const page = typeof pagina === "string" && /^[1-9]\d{0,8}$/.test(pagina) ? Number(pagina) : 1;
  const portfolio = await readPortfolio(id, page);
  const goals = portfolio?.goals;
  if (!portfolio || !goals) return <QueryError title="Detalhes da meta" message="Não foi possível consultar a meta." />;
  if (!goals.length) notFound();

  const goal = goals[0];
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
      <div className="min-w-0">
        <GoalCard goal={goal} detail />
        <ContributionForm key={id} goalId={id} />
        <div className="mt-2 flex justify-center">
          <Manage goal={goal} />
        </div>
      </div>
      <TransactionHistory goalId={id} page={page} result={portfolio.history} />
    </div>
  );
}
