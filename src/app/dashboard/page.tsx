import { QueryError } from "../../components/ui/QueryError";
import Link from "next/link";
import { Target } from "lucide-react";
import { readGoals } from "../../lib/supabase/goals";
import { GoalCard } from "../../components/goals/GoalCard";
import { Banner } from "../../components/ui/Banner";
import { formatAmount } from "../../lib/goals";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const goals = await readGoals();
  if (!goals) return <QueryError title="Visão geral" message="Não foi possível carregar suas metas." />;
  const saved = goals.reduce((sum, goal) => sum + goal.savings.saved, BigInt(0));

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Visão geral</h1>
      <Banner>
        <h2 className="flex items-center gap-2 font-medium text-emerald-100">
          <Target size={20} /> {goals.length ? "Total economizado" : "Minhas metas"}
        </h2>
        <p className="mt-3 max-w-xl text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">
          {goals.length ? `R$ ${formatAmount(saved)}` : "Qual é o seu próximo objetivo?"}
        </p>
        {!goals.length && <Link href="/metas/nova" className="mt-5 inline-block rounded-xl bg-accent px-5 py-3 font-semibold text-brand hover:bg-emerald-300">Criar minha primeira meta</Link>}
        <p className="mt-5 max-w-sm text-sm text-emerald-100">A estimativa mensal considera o que falta para cada meta, sem incluir rendimentos.</p>
      </Banner>
      {goals.length > 0 && <h2 className="mt-8 text-2xl font-semibold">Minhas metas ({goals.length})</h2>}
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {goals.map(goal => <GoalCard key={goal.id} goal={goal} />)}
      </div>
    </>
  );
}
