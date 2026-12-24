import { QueryError } from "../../components/ui/QueryError";
import Link from "next/link";
import { Target, Wallet, Sparkles, CalendarDays, CircleCheck, Clock3 } from "lucide-react";
import { readPortfolio } from "../../lib/supabase/goals";
import { Explorer } from "../../components/goals/Explorer";
import { overview } from "../../lib/portfolio";
import { brazilDate } from "../../lib/goals";
import { Banner } from "../../components/ui/Banner";
import { formatAmount } from "../../lib/goals";

export const metadata = { title: "Painel" };

export default async function Dashboard() {
  const portfolio = await readPortfolio();
  if (!portfolio) return <QueryError title="Visão geral" message="Não foi possível carregar suas metas." />;
  const { goals, scope } = portfolio;
  const planner = (
    <Link href="/planejador" prefetch={false} className="control border-action/25 bg-emerald-50 text-action hover:border-action">
      <Sparkles size={17} aria-hidden /> Planejador inteligente
    </Link>
  );
  const heading = (
    <h1 className="mb-6 text-3xl font-semibold tracking-tight wrap-anywhere">{portfolio.welcome}</h1>
  );
  if (!goals.length)
    return (
      <>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">{heading}{planner}</div>
        <section className="panel flex flex-col items-center text-center" aria-labelledby="empty-title">
          <div className="my-8 grid size-24 place-items-center rounded-full bg-emerald-50 text-action ring-8 ring-emerald-100/40">
            <Target size={48} strokeWidth={1.6} aria-hidden />
          </div>
          <h2 id="empty-title" className="text-2xl font-semibold tracking-tight">
            Nenhuma meta ainda
          </h2>
          <p className="mt-3 max-w-sm text-muted">
            Cadastre sua primeira meta e comece a planejar suas conquistas.
          </p>
          <Link
            href="/metas/nova"
            className="mt-6 mb-8 rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-action"
          >
            Criar minha primeira meta
          </Link>
        </section>
      </>
    );
  const today = brazilDate();
  const { saved, target, remaining, monthly, open, completed } = overview(goals);
  return (
    <div className="-mt-2 md:-mt-4">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">
          {portfolio.welcome}
        </h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <Clock3 size={16} aria-hidden /> {open.length} em andamento
          </span>
          <span className="flex items-center gap-1.5">
            <CircleCheck className="text-action" size={16} aria-hidden />
            {completed} {completed === 1 ? "concluída" : "concluídas"}
          </span>
          {planner}
        </div>
      </div>
      <Banner compact>
        <h2 className="sr-only">Resumo de todas as metas</h2>
        <dl className="grid grid-cols-2 items-center gap-y-5 tabular-nums md:grid-cols-[1.2fr_1fr_1fr]">
          <div className="col-span-2 min-w-0 max-md:pr-[23%] md:col-span-1 md:pr-4">
            <dt className="flex items-center gap-2 text-sm font-medium text-emerald-100">
              <Wallet size={17} aria-hidden /> Total economizado
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl xl:text-4xl">
              R$ {formatAmount(saved)}
              <span className="mt-1 block text-sm font-normal tracking-normal text-emerald-100">
                de R$ {formatAmount(target)} em objetivos
              </span>
            </dd>
          </div>
          <div className="min-w-0 self-start pr-2 md:self-center md:border-l md:border-white/20 md:pl-5 lg:pl-7">
            <dt className="flex items-center gap-2 text-sm text-emerald-100">
              <Target size={17} aria-hidden className="max-sm:hidden" /> Valor restante
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight wrap-anywhere sm:text-2xl">
              R$ {formatAmount(remaining)}
            </dd>
          </div>
          <div className="min-w-0 self-start border-l border-white/20 pl-3 md:self-center md:pl-5 lg:pl-7">
            <dt className="flex items-center gap-2 text-sm text-emerald-100">
              <CalendarDays size={17} aria-hidden className="max-sm:hidden" /> Referência mensal
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight text-[#90f2c2] wrap-anywhere sm:text-2xl">
              R$ {formatAmount(monthly)}
              <span className="mt-1 block text-xs font-normal tracking-normal text-emerald-100">Metas em andamento</span>
            </dd>
          </div>
        </dl>
      </Banner>
      <Explorer key={scope} scope={scope} goals={goals} today={today} />
    </div>
  );
}
