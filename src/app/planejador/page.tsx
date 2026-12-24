import Link from "next/link";
import { ArrowLeft, Sparkles, Target } from "lucide-react";
import { QueryError } from "../../components/ui/QueryError";
import { brazilDate } from "../../lib/goals";
import { readPortfolio } from "../../lib/supabase/goals";
import { Planner } from "./Planner";

export const metadata = { title: "Planejador inteligente" };

export default async function PlannerPage() {
  const portfolio = await readPortfolio();
  if (!portfolio) return <QueryError title="Planejador inteligente" message="Não foi possível carregar suas metas." />;
  const goals = portfolio.goals.filter(g => g.savings.remaining > 0)
    .map(({ id, name, icon, category, deadline, priority, target_amount_cents, savings }) =>
      ({ id, name, icon, category, deadline, priority, target_amount_cents, saved: savings.saved }));
  return (
    <div className="-mt-5 md:-mt-8">
      <Link href="/dashboard" className="inline-flex items-center gap-2 py-2 text-sm font-medium text-action hover:underline">
        <ArrowLeft size={16} /> Voltar ao painel
      </Link>
      <div className="mt-1 mb-4 flex items-start gap-3">
        <Sparkles aria-hidden className="size-11 shrink-0 rounded-xl bg-emerald-50 p-2.5 text-action" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Planejador inteligente</h1>
          <p className="mt-1 text-sm text-muted">Simule seus aportes sem registrar movimentações.</p>
        </div>
      </div>
      {goals.length ? <Planner key={portfolio.scope} goals={goals} today={brazilDate()} /> : (
        <section className="panel py-12 text-center">
          <Target className="mx-auto mb-4 text-action" size={36} />
          <h2 className="text-xl font-semibold">{portfolio.goals.length ? "Todas as metas foram concluídas" : "Nenhuma meta ainda"}</h2>
          <p className="mt-2 mb-5 text-muted">Crie uma meta para simular seus próximos aportes.</p>
          <Link className="control bg-brand text-white" href="/metas/nova">Criar meta</Link>
        </section>
      )}
    </div>
  );
}
