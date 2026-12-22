import Link from "next/link";
import { Target } from "lucide-react";
import { readGoals } from "../../lib/supabase/goals";
import { GoalCard } from "../../components/goals/GoalCard";
import { Banner } from "../../components/ui/Banner";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const goals = await readGoals();
  if (!goals) return <p role="alert">Não foi possível carregar suas metas. Recarregue a página.</p>;

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Visão geral</h1>
      <Banner>
        <h2 className="flex items-center gap-2 font-medium text-emerald-100">
          <Target size={20} /> Minhas metas
        </h2>
        <p className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {goals.length ? `${goals.length} ${goals.length === 1 ? "meta cadastrada" : "metas cadastradas"}` : "Qual é o seu próximo objetivo?"}
        </p>
        {!goals.length && <Link href="/metas/nova" className="mt-5 inline-block rounded-xl bg-accent px-5 py-3 font-semibold text-brand hover:bg-emerald-300">Criar minha primeira meta</Link>}
        <p className="mt-5 max-w-sm text-sm text-emerald-100">A estimativa mensal considera o que falta para cada meta, sem incluir rendimentos.</p>
      </Banner>
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {goals.map(goal => <GoalCard key={goal.id} goal={goal} />)}
      </div>
    </>
  );
}
