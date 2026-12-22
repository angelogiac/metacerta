import { Wallet, FlaskConical } from "lucide-react";
import { goals, totalSaved } from "../../data/demo";
import { GoalCard } from "../../components/goals/GoalCard";
import { Banner } from "../../components/ui/Banner";

export const metadata = { title: "Painel" };

export default function Dashboard() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Visão geral</h1>
        <p className="flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-medium text-action">
          <FlaskConical size={16} /> Dados demonstrativos
        </p>
      </div>
      <Banner>
        <h2 className="flex items-center gap-2 font-medium text-emerald-100">
          <Wallet size={20} /> Total economizado
        </h2>
        <p className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{totalSaved}</p>
        <p className="mt-5 text-sm text-emerald-100">Em {goals.length} metas financeiras</p>
      </Banner>
      <h2 className="mt-9 mb-5 text-2xl font-semibold tracking-tight">Minhas metas</h2>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {goals.map(goal => <GoalCard key={goal.id} goal={goal} />)}
      </div>
    </>
  );
}
