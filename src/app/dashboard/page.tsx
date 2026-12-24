import { QueryError } from "../../components/ui/QueryError";
import Link from "next/link";
import { Target } from "lucide-react";
import { readPortfolio } from "../../lib/supabase/goals";
import { Explorer } from "../../components/goals/Explorer";
import { Evolution } from "../../components/goals/Evolution";
import { Milestones } from "../../components/goals/Milestones";
import { overview } from "../../lib/portfolio";
import { brazilDate, categories } from "../../lib/goals";
import { Performance } from "../../components/goals/Performance";
import { Banner } from "../../components/ui/Banner";
import { formatAmount } from "../../lib/goals";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const portfolio = await readPortfolio();
  if (!portfolio) return <QueryError title="Visão geral" message="Não foi possível carregar suas metas." />;
  const { goals, daily, scope } = portfolio;
  const today = brazilDate();
  const { saved, target, remaining, monthly, open, completed, milestones } = overview(goals);
  const distribution = Object.entries(categories)
    .map(([key, label]) => ({
      label,
      value: goals.reduce((sum, g) => (g.category === key ? sum + g.savings.saved : sum), BigInt(0)),
    }))
    .filter((d) => d.value > BigInt(0));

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
        {!goals.length && (
          <Link
            href="/metas/nova"
            className="mt-5 inline-block rounded-xl bg-accent px-5 py-3 font-semibold text-brand hover:bg-emerald-300"
          >
            Criar minha primeira meta
          </Link>
        )}
        <p className="mt-5 max-w-sm text-sm text-emerald-100">
          A estimativa mensal considera apenas metas em andamento, sem incluir rendimentos.
        </p>
      </Banner>
      {goals.length > 0 && (
        <>
          <section className="panel mt-5" aria-label="Resumo de todas as metas">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Objetivos", "R$ " + formatAmount(target)],
                ["Valor restante", "R$ " + formatAmount(remaining)],
                ["Economia mensal necessária", "R$ " + formatAmount(monthly)],
                ["Em andamento · Concluídas", open.length + " · " + completed],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="mt-1 text-xl font-semibold wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
            <Milestones scope={scope} items={milestones} />
            <details className="mt-2">
              <summary className="cursor-pointer py-2 font-semibold text-action">
                Análise financeira e prazos
              </summary>
              <div className="mt-4 grid gap-8 md:grid-cols-2">
                <Evolution daily={daily} today={today} />
                <div className="space-y-3 text-sm">
                  <h3 className="font-semibold">Acumulado por categoria</h3>
                  {!distribution.length && <p>Nenhum aporte registrado.</p>}
                  {distribution.map(({ label, value }) => (
                    <div key={label} className="wrap-anywhere">
                      {label} · R$ {formatAmount(value)}
                      <progress
                        className="block w-full accent-action"
                        aria-label={label}
                        value={Number(value)}
                        max={Number(saved)}
                      />
                    </div>
                  ))}
                  <h3 className="font-semibold">Próximos vencimentos</h3>
                  {!open.length && <p>Nenhum prazo em aberto.</p>}
                  {open.slice(0, 3).map((g) => (
                    <Link className="block wrap-anywhere hover:underline" key={g.id} href={"/metas/" + g.id}>
                      {g.deadline.split("-").reverse().join("/")} · {g.name}
                    </Link>
                  ))}
                </div>
              </div>
              <Performance goals={goals} />
            </details>
          </section>
          <Explorer key={scope} scope={scope} goals={goals} today={today} />
        </>
      )}
    </>
  );
}
