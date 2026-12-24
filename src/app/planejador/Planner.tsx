"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight, ArrowUp, BookOpen, CalendarDays, Car, CheckCircle2, ChevronDown, Clock3,
  House, ListChecks, Minus, Plane, Scale, ShieldCheck, Star, Target,
} from "lucide-react";
import { formatAmount, priorities } from "../../lib/goals";
import { parseBudget, requirements, simulate, type Objective, type Plan, type Strategy } from "../../lib/planner";
import styles from "./planner.module.css";

const strategies = [
  ["balanced", "Equilibrada", Scale, "Divide igualmente entre as metas em aberto."],
  ["priority", "Prioridades primeiro", Star, "Distribui mais dinheiro para as metas mais importantes, sem deixar as demais de lado."],
  ["deadline", "Prazos primeiro", CalendarDays, "Destina mais dinheiro às metas com prazos mais próximos."],
] as const;
const money = (n: bigint) => "R$ " + formatAmount(n);
const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const monthLabel = (n: number) => monthNames[n % 12] + "/" + Math.floor(n / 12);
const maxBudget = BigInt(Number.MAX_SAFE_INTEGER);

function months(n: number) {
  return n.toLocaleString("pt-BR") + (n === 1 ? " mês" : " meses");
}

function Money({ value }: { value: bigint }) {
  return <span key={String(value)} className={styles.money}>{money(value)}</span>;
}

function GoalResult({ item }: { item: Plan["items"][number] }) {
  const { goal, amount, forecast, expired, delta, cycles, duration } = item;
  const auto = { travel: Plane, home: House, reserve: ShieldCheck, other: Target }[goal.category];
  const Icon = ({ auto, car: Car, shield: ShieldCheck, book: BookOpen, plane: Plane, home: House, target: Target })[goal.icon ?? "auto"];
  // A meta pode receber o primeiro aporte só depois de outra terminar.
  const late = expired || (delta !== null && delta > 0) || (forecast === null && !!cycles);
  const Badge = late ? Clock3 : delta === null ? Minus : delta < 0 ? ArrowUp : CheckCircle2;
  const timing = delta === null ? (cycles ? "Após 9999" : "Sem previsão")
    : delta === 0 ? (expired ? "Prazo vencido" : "No prazo")
    : months(Math.abs(delta)) + (delta < 0 ? " antes" : " depois");

  return (
    <article className={styles.card} data-state={late ? "risk" : delta === null ? "none" : "positive"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="size-9 shrink-0 rounded-xl bg-emerald-50 p-2 text-action" aria-hidden />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{goal.name}</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-muted">
              <span aria-hidden className={"size-1.5 rounded-full " + ["", "bg-sky-500", "bg-amber-500", "bg-rose-500"][item.priority]} />
              <span className="sr-only">Prioridade </span>{priorities[item.priority]}
            </span>
          </div>
        </div>
        <span className={styles.badge}><Badge size={16} aria-hidden />{timing}</span>
      </div>
      <dl className={styles.values}>
        <div><dt>Falta guardar</dt><dd>{money(item.balance)}</dd></div>
        <div><dt>Aporte no 1º mês</dt><dd><Money value={amount} /></dd></div>
      </dl>
      <div className={styles.dates}>
        <div>Prazo original<strong>{goal.deadline.split("-").reverse().join("/")}</strong></div>
        <ArrowRight size={18} aria-hidden />
        <div>Previsão<strong>{forecast === null ? "—" : monthLabel(forecast)}</strong></div>
        {forecast !== null && <span>{duration ? "Em " + months(Number(duration)) : "Neste mês"}</span>}
      </div>
    </article>
  );
}

export function Planner({ goals, today }: { goals: Objective[]; today: string }) {
  const all = useMemo(() => requirements(goals, today), [goals, today]);
  const [excluded, exclude] = useState(() => new Set(all.filter(x => x.expired).map(x => x.goal.id)));
  const rows = useMemo(() => all.filter(x => !excluded.has(x.goal.id)), [all, excluded]);
  const [input, setInput] = useState("0,00");
  const [strategy, choose] = useState<Strategy>("balanced");
  const [rangeLimit, setRangeLimit] = useState(0);
  const budget = parseBudget(input);
  const plan = useMemo(() => simulate(rows, today, budget ?? BigInt(0), strategy),
    [rows, today, budget, strategy]);
  const sliderMax = Math.min(Number(maxBudget), Math.max(100000, rangeLimit, Number(budget),
    Math.ceil(Number(rows.reduce((sum, row) => sum + row.balance, BigInt(0))) / 10000) * 10000));
  const valid = budget !== null && rows.length > 0;
  return (
    <div className="space-y-4 tabular-nums">
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(19rem,35%)_1fr] lg:gap-5">
        <div className={styles.controls}>
          <section className={styles.budget}>
            <label className="font-medium" htmlFor="budget">Quanto você pode guardar por mês?</label>
            <div className="my-1.5 flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-2xl font-semibold xl:text-3xl">
              R$
              <input id="budget" className="min-w-0 grow bg-transparent" value={input} maxLength={24}
                inputMode="decimal" autoComplete="off" onFocus={e => e.target.select()}
                onChange={e => { setInput(e.target.value); setRangeLimit(Number(parseBudget(e.target.value))); }} aria-invalid={budget === null}
                aria-describedby={budget === null ? "budget-error" : undefined}
                onBlur={() => { if (budget !== null) setInput(formatAmount(budget)); }} />
            </div>
            {budget === null && <p id="budget-error" role="alert" className="text-sm">Informe um valor entre zero e {money(maxBudget)}, com até duas casas decimais.</p>}
            <input type="range" className="h-7 w-full cursor-pointer accent-[#61e6b3]" min={0} max={sliderMax} step="1"
              aria-label="Ajustar orçamento mensal" aria-valuetext={money(budget ?? BigInt(0))}
              value={Number(budget)} onChange={e => { setRangeLimit(sliderMax); setInput(formatAmount(BigInt(e.target.value))); }} />
            <div className="flex justify-between gap-2 text-xs text-emerald-100"><span>R$ 0</span><span>{money(BigInt(sliderMax))}</span></div>
          </section>
          <section className="panel p-3! text-sm">
            <fieldset className="hidden min-w-0 lg:block">
              <legend className="mb-2 font-semibold">Estratégia de distribuição</legend>
              {strategies.map(([key, title, Icon]) => (
                <button key={key} className={styles.choice} aria-pressed={strategy === key} onClick={() => choose(key)}>
                  <Icon size={16} aria-hidden /> {title}
                  {strategy === key && <CheckCircle2 className="ml-auto" size={16} aria-hidden />}
                </button>
              ))}
            </fieldset>
            <label className="flex flex-wrap items-center justify-between gap-1 font-medium lg:hidden">
              Estratégia
              <select className="min-h-10 max-w-full rounded-lg border border-line bg-surface px-2"
                value={strategy} onChange={e => choose(e.target.value as Strategy)}>
                {strategies.map(([key, title]) => <option value={key} key={key}>{title}</option>)}
              </select>
            </label>
            <p className="mt-2 text-sm text-muted">{strategies.find(([key]) => key === strategy)?.[3]}</p>
          </section>
          <details className="panel p-3! text-sm">
            <summary className="flex cursor-pointer items-center gap-2 font-semibold">
              <ListChecks className="shrink-0 text-action" size={20} /> Escolher metas ({rows.length} de {all.length})
              <ChevronDown size={18} className="ml-auto shrink-0" />
            </summary>
            <div className="mt-3 grid max-h-48 gap-3 overflow-auto p-1">
              {all.map(({goal, expired}) => (
                <label key={goal.id} className="flex items-center gap-3 text-sm wrap-anywhere">
                  <input className="shrink-0" type="checkbox" checked={!excluded.has(goal.id)} onChange={e => {
                    const next = new Set(excluded);
                    if (e.target.checked) next.delete(goal.id);
                    else next.add(goal.id);
                    exclude(next);
                  }} />
                  {goal.name}{expired && " · Vencida"}
                </label>
              ))}
            </div>
          </details>
        </div>
        <section className="min-w-0 space-y-3" aria-labelledby="results">
          <h2 id="results" className="sr-only">Previsões das metas</h2>
          {!rows.length ? (
            <p className="panel" role="status">Selecione ao menos uma meta. Metas vencidas começam desmarcadas.</p>
          ) : !valid ? (
            <p className="panel">Confira o orçamento para visualizar as estimativas.</p>
          ) : (
            <>
              <p className="text-sm text-muted" role="status">
                {!plan.budget ? "Informe um valor mensal para ver as previsões."
                  : plan.finalUnused
                    ? (plan.elapsed === BigInt(1) ? "Sobra no 1º mês da simulação" : "Sobra no último mês da simulação") + " · " + money(plan.finalUnused)
                    : "Os aportes são redistribuídos automaticamente conforme as metas terminam."}
                <span className="sr-only">{plan.punctual} de {rows.length} metas no prazo.</span>
              </p>
              {plan.items.map(item => <GoalResult key={item.goal.id} item={item} />)}
              <details className="text-sm leading-relaxed text-muted wrap-anywhere">
                <summary className="cursor-pointer py-2 font-semibold text-action">Como chegamos a essas previsões?</summary>
                <p>O primeiro aporte é simulado {plan.immediate ? "neste mês" : "no próximo mês"}. Ao concluir uma meta, a sobra passa para as demais no mesmo mês. A comparação considera mês e ano, sem rendimentos.</p>
              </details>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
