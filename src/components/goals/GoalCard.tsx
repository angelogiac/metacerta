import styles from "./GoalCard.module.css";
import { Favorite } from "./Manage";
import Link from "next/link";
import { BookOpen, Car, CalendarDays, House, Plane, ShieldCheck, Target } from "lucide-react";
import { formatAmount, categories as labels, priorities, type Goal } from "../../lib/goals";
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
    expired: "Prazo vencido",
    today: "Vence hoje",
    thisMonth: "Vence neste mês",
    scheduled: months === 1 ? "1 mês" : `${months} meses`,
  }[status];
  const category = Object.hasOwn(categories, goal.category) ? goal.category : "other";
  const style = categories[category];
  const Icon = ({ auto: style.Icon, car: Car, book: BookOpen, home: House, plane: Plane, target: Target, shield: ShieldCheck })[goal.icon ?? "auto"];
  const color = ({ auto: style.color, green: categories.travel.color, orange: categories.home.color, purple: categories.other.color, blue: categories.reserve.color })[goal.color ?? "auto"];
  const priority = goal.priority === 1 || goal.priority === 3 ? goal.priority : 2;

  if (!detail) return (
    <article className="relative flex min-w-0 flex-col rounded-panel border border-line bg-surface p-5 shadow-panel tabular-nums has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-action hover:border-accent/70 hover:shadow-md motion-safe:transition-[border-color,box-shadow]">
      <div className="flex items-start gap-3">
        <Icon aria-hidden className={`mt-0.5 size-11 shrink-0 rounded-xl p-2.5 ${styles.icon} ${color}`} />
        <div className="min-w-0 grow">
          <h3 className="text-lg leading-tight font-semibold tracking-tight wrap-anywhere">
            <Link href={`/metas/${goal.id}`} className="after:absolute after:inset-0 after:rounded-panel hover:text-action">
              {goal.name}
            </Link>
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {labels[category]}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2 py-0.5 font-medium">
              <span aria-hidden className={`size-1.5 rounded-full ${["", "bg-sky-500", "bg-amber-500", "bg-rose-500"][priority]}`} />
              <span className="sr-only">Prioridade </span>{priorities[priority]}
            </span>
          </div>
        </div>
        <Favorite goal={goal} compact />
      </div>
      <div className="mt-auto pt-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2">
          <p className="min-w-0 text-sm text-muted wrap-anywhere">
            <span className="sr-only">Já guardado </span>
            <strong className="text-xl font-semibold tracking-tight text-[light-dark(#0f2923,#eff8f6)]">R$ {formatAmount(saved)}</strong>{" "}
            de R$ {formatAmount(goal.target_amount_cents)}
          </p>
          <strong className="text-sm font-semibold text-action">{percent.toLocaleString("pt-BR")}%</strong>
        </div>
        <ProgressBar value={percent} label={`Progresso da meta ${goal.name}`} />
        <div className={`mt-5 flex min-h-13 flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl px-3 py-3 ${monthly === null ? "bg-[light-dark(#fffbeb,#42301f)] text-[light-dark(#793000,#ffcb85)]" : "bg-emerald-50 text-action"}`}>
          <span className="text-sm font-medium">
            {status === "completed" ? "Meta atingida!" : monthly === null ? "Prazo vencido" : status === "today" ? "Necessário hoje" : "Guardar por mês"}
          </span>
          {monthly !== null && status !== "completed" && (
            <strong className="text-lg tracking-tight wrap-anywhere">R$ {formatAmount(monthly)}</strong>
          )}
          {excess > BigInt(0) && <span className="text-sm wrap-anywhere">Excedente de R$ {formatAmount(excess)}</span>}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} aria-hidden />
            <span className="sr-only">Data limite </span>
            <time dateTime={goal.deadline}>{goal.deadline.split("-").reverse().join("/")}</time>
            {monthly !== null && status !== "completed" && <span>· {term}</span>}
          </span>
          {remaining > 0 && <span className="wrap-anywhere">Falta guardar R$ {formatAmount(remaining)}</span>}
        </div>
      </div>
    </article>
  );

  return (
    <article className="relative rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6 has-[a:hover]:border-accent">
      <div className="flex items-center gap-3">
        <Icon className={`${styles.icon} size-11 shrink-0 rounded-xl p-2.5 ${color}`} />
        <h1 className="min-w-0 grow text-lg font-semibold leading-tight tracking-tight wrap-anywhere">{goal.name}</h1>
        <Favorite goal={goal} compact />
      </div>
      <div className="my-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm text-muted">Já guardado</p>
            <p className="text-2xl font-bold tracking-tight wrap-anywhere">R$ {formatAmount(saved)}</p>
          </div>
          <strong className="text-lg text-action tabular-nums">{percent.toLocaleString("pt-BR")}%</strong>
        </div>
        <p className="mt-1 mb-3 text-sm text-muted wrap-anywhere">Meta de R$ {formatAmount(goal.target_amount_cents)}</p>
        <ProgressBar value={percent} label={`Progresso da meta ${goal.name}`} />
        {excess > BigInt(0) && (
          <p className="mt-2 text-sm font-semibold text-action wrap-anywhere">Excedente de R$ {formatAmount(excess)}</p>
        )}
      </div>
      <div className={`rounded-xl p-4 ${monthly === null ? "bg-[light-dark(#fffbeb,#42301f)] text-[light-dark(#793000,#ffcb85)]" : "bg-emerald-50 text-action"}`}>
        {status === "completed" && <p className="mb-1 font-bold">Meta atingida!</p>}
        <p className="text-sm font-medium">
          {monthly === null ? "Prazo vencido" : status === "today" ? "Necessário hoje" : "Valor a guardar por mês"}
        </p>
        <p className="text-xl font-bold tracking-tight wrap-anywhere">
          {monthly === null ? "Revise a data limite" : `R$ ${formatAmount(monthly)}`}
        </p>
      </div>
      <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
        {[
          ["Prioridade", priorities[priority]],
          ["Categoria", labels[category]],
          ["Falta guardar", `R$ ${formatAmount(remaining)}`],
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
