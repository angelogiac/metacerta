import { QueryError } from "../../../components/ui/QueryError";
import { TransactionHistory } from "../../../components/goals/TransactionHistory";
import { notFound } from "next/navigation";
import { GoalCard } from "../../../components/goals/GoalCard";
import { Evolution } from "../../../components/goals/Evolution";
import { Milestones } from "../../../components/goals/Milestones";
import { overview } from "../../../lib/portfolio";
import { Manage } from "../../../components/goals/Manage";
import { brazilDate } from "../../../lib/goals";
import { authenticatedClient, readPortfolio } from "../../../lib/supabase/goals";
import { readTransactions } from "../../../lib/supabase/transactions";
import { isGoalId } from "../../../lib/goals";
import { ContributionForm } from "../../../components/goals/ContributionForm";

export const metadata = { title: "Detalhes da meta" };

export default async function GoalDetails({ params, searchParams }: PageProps<"/metas/[id]">) {
  const { id } = await params;
  if (!isGoalId(id)) notFound();
  const { pagina } = await searchParams;
  const page = typeof pagina === "string" && /^[1-9]\d{0,8}$/.test(pagina) ? Number(pagina) : 1;
  const [portfolio, history] = await Promise.all([
    readPortfolio(id),
    authenticatedClient()
      .then(client => client ? readTransactions(client, id, page) : null)
      .catch(() => null),
  ]);
  const goals = portfolio?.goals;
  if (!portfolio || !goals) return <QueryError title="Detalhes da meta" message="Não foi possível consultar a meta." />;
  if (!goals.length) notFound();

  return (
    <>
      <GoalCard goal={goals[0]} detail />
      <Milestones scope={portfolio.scope} items={overview(goals).milestones.slice(0,-1)} compact/>
      <div className="mt-3"><Manage goal={goals[0]}/></div>
      <ContributionForm key={id} goalId={id} />
      <section className="panel mt-5">
        <Evolution daily={portfolio.daily} today={brazilDate()} deadline={goals[0].deadline}
          start={goals[0].created_at ? brazilDate(new Date(goals[0].created_at)) : undefined} target={goals[0].target_amount_cents}/>
      </section>
      <TransactionHistory goalId={id} page={page} result={history} />
    </>
  );
}
