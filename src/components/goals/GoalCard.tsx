import { Favorite } from "./Manage";
import Link from "next/link";
import { BookOpen, Car, ArrowUpRight, House, Plane, ShieldCheck, Target } from "lucide-react";
import { formatAmount, categories as labels, type Goal } from "../../lib/goals";
import { ProgressBar } from "../ui/ProgressBar";
import { calculateProgress, type Savings } from "../../lib/savings";

const categories = {
  other: { Icon: Target, color: "bg-purple-100 text-purple-800" },
  travel: { Icon: Plane, color: "bg-emerald-100 text-action" },
  reserve: { Icon: ShieldCheck, color: "bg-blue-100 text-blue-800" },
  home: { Icon: House, color: "bg-orange-100 text-orange-800" },
};

export function GoalCard({ goal, detail = false }: { goal: Goal & { savings: Savings }; detail?: boolean }) {
  const { saved, remaining, monthly, months, status } = goal.savings;
  const { percent, excess } = calculateProgress(saved, goal.target_amount_cents);
  const term = {
    completed: "Meta atingida!",
    expired: "Prazo expirado",
    today: "Vence hoje",
    thisMonth: "Vence neste mês",
    scheduled: months === 1 ? "1 mês" : `${months} meses`,
  }[status];
  const category = Object.hasOwn(categories, goal.category) ? goal.category : "other";
  const style = categories[category];
  const Icon = ({ auto: style.Icon, car: Car, book: BookOpen, home: House, plane: Plane, target: Target, shield: ShieldCheck })[goal.icon ?? "auto"];
  const color = ({ auto: style.color, green: categories.travel.color, orange: categories.home.color, purple: categories.other.color, blue: categories.reserve.color })[goal.color ?? "auto"];
  const Heading = detail ? "h1" : "h3";

  return (
    <article className="relative rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6 has-[a:hover]:border-accent">
      <div className="flex items-center gap-3">
        <Icon className={`size-11 shrink-0 rounded-xl p-2.5 ${color}`} />
        <Heading className="min-w-0 grow text-lg font-semibold leading-tight tracking-tight wrap-anywhere">
          {detail ? goal.name : (
            <Link prefetch={false} href={`/metas/${goal.id}`} className="flex items-center justify-between gap-2 after:absolute after:inset-0">
              {goal.name}<ArrowUpRight size={19} className="shrink-0 text-muted" />
            </Link>
          )}
        </Heading>
        <Favorite goal={goal}/>
      </div>
      <div className="my-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm text-muted">Valor acumulado</p>
            <p className="text-2xl font-bold tracking-tight wrap-anywhere">R$ {formatAmount(saved)}</p>
          </div>
          <strong className="text-lg text-action tabular-nums">{percent.toLocaleString("pt-BR")}%</strong>
        </div>
        <p className="mt-1 mb-3 text-sm text-muted wrap-anywhere">Objetivo de R$ {formatAmount(goal.target_amount_cents)}</p>
        <ProgressBar value={percent} label={`Progresso da meta ${goal.name}`} />
        {excess > BigInt(0) && (
          <p className="mt-2 text-sm font-semibold text-action wrap-anywhere">Excedente de R$ {formatAmount(excess)}</p>
        )}
      </div>
      <div className={`rounded-xl p-4 ${monthly === null ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-action"}`}>
        {status === "completed" && <p className="mb-1 font-bold">Meta atingida!</p>}
        <p className="text-sm font-medium">
          {monthly === null ? "Prazo expirado" : status === "today" ? "Necessário hoje" : "Economia mensal necessária"}
        </p>
        <p className="text-xl font-bold tracking-tight wrap-anywhere">
          {monthly === null ? "Sem parcelas futuras" : `R$ ${formatAmount(monthly)}`}
        </p>
      </div>
      <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
        {[
          ["Prioridade", ["", "Baixa", "Média", "Alta"][goal.priority ?? 2]],
          ["Categoria", labels[category]],
          ["Valor restante", `R$ ${formatAmount(remaining)}`],
          ["Data limite", goal.deadline.split("-").reverse().join("/")],
          ...(monthly !== null && status !== "completed" ? [["Prazo restante", term]] : []),
        ].map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-2">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
