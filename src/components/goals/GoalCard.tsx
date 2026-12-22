import Link from "next/link";
import { ArrowUpRight, House, Plane, ShieldCheck, Target } from "lucide-react";
import { formatAmount, categories as labels, type Goal } from "../../lib/goals";
import { ProgressBar } from "../ui/ProgressBar";

const categories = {
  other: { Icon: Target, color: "bg-purple-100 text-purple-800" },
  travel: { Icon: Plane, color: "bg-emerald-100 text-action" },
  reserve: { Icon: ShieldCheck, color: "bg-blue-100 text-blue-800" },
  home: { Icon: House, color: "bg-orange-100 text-orange-800" },
};

export function GoalCard({ goal, detail = false }: { goal: Goal; detail?: boolean }) {
  const category = Object.hasOwn(categories, goal.category) ? goal.category : "other";
  const { Icon, color } = categories[category];
  const Heading = detail ? "h1" : "h3";

  return (
    <article className="relative rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6 has-[a:hover]:border-accent">
      <div className="flex items-center gap-3">
        <Icon className={`size-11 shrink-0 rounded-xl p-2.5 ${color}`} />
        <Heading className="min-w-0 grow text-lg font-semibold leading-tight tracking-tight wrap-anywhere">
          {detail ? goal.name : (
            <Link href={`/metas/${goal.id}`} className="flex items-center justify-between gap-2 after:absolute after:inset-0">
              {goal.name}<ArrowUpRight size={19} className="shrink-0 text-muted" />
            </Link>
          )}
        </Heading>
      </div>
      <div className="mt-7 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-muted">Valor objetivo</p>
          <p className="text-xl font-semibold tracking-tight">R$ {formatAmount(goal.target_amount_cents)}</p>
        </div>
        <span className="font-bold text-action">0%</span>
      </div>
      <ProgressBar label={goal.name} value={0} />
      <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        {[
          ["Categoria", labels[category]],
          ["Prazo", goal.deadline.split("-").reverse().join("/")],
          ["Economia mensal", "Em breve"],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-2">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
