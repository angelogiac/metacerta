import Link from "next/link";
import { ArrowUpRight, House, Plane, ShieldCheck } from "lucide-react";
import type { Goal } from "../../data/demo";
import { ProgressBar } from "../ui/ProgressBar";

const categories = {
  travel: { Icon: Plane, color: "bg-emerald-100 text-action" },
  reserve: { Icon: ShieldCheck, color: "bg-blue-100 text-blue-800" },
  home: { Icon: House, color: "bg-orange-100 text-orange-800" },
};

export function GoalCard({ goal, detail = false }: { goal: Goal; detail?: boolean }) {
  const { Icon, color } = categories[goal.category];
  const Heading = detail ? "h1" : "h3";

  return (
    <article className="relative rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6 has-[a:hover]:border-accent">
      <div className="flex items-center gap-3">
        <Icon className={`size-11 shrink-0 rounded-xl p-2.5 ${color}`} />
        <Heading className="grow text-lg font-semibold leading-tight tracking-tight">
          {detail ? goal.name : (
            <Link href={`/metas/${goal.id}`} className="flex items-center justify-between gap-2 after:absolute after:inset-0">
              {goal.name}<ArrowUpRight size={19} className="shrink-0 text-muted" />
            </Link>
          )}
        </Heading>
      </div>
      <div className="mt-7 mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-2xl font-semibold tracking-tight"><span className="sr-only">Acumulado </span>{goal.saved}</p>
          <p className="text-sm text-muted">de {goal.target}</p>
        </div>
        <span className="font-bold text-action">{goal.progress}%</span>
      </div>
      <ProgressBar label={goal.name} value={goal.progress} />
      <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        {[
          ["Prazo", goal.deadline],
          ["Valor restante", goal.remaining],
          ["Economia mensal necessária", goal.monthly],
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
