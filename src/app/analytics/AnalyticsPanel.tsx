import { ChartColumn, Goal, MousePointerClick, Target } from "lucide-react";
import { rate, totals, type Channel } from "../../lib/analytics";

const panel = "rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6";
const number = (value: number) => value.toLocaleString("pt-BR");

function Chart({ rows }: { rows: Channel[] }) {
  const max = Math.max(1, ...rows.map(row => row.visits));
  return (
    <section className={panel}>
      <h2 className="text-xl font-semibold">Visitas por canal</h2>
      <div className="my-5 flex flex-wrap gap-4 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-brand" />Visitas</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-emerald-600" />Convertidas</span>
      </div>
      <ul aria-hidden="true" className="space-y-5">
        {rows.map(row => (
          <li key={row.channel} className="space-y-1 text-sm font-medium">
            <p>{row.channel}</p>
            {[row.visits, row.converted].map((count, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="h-3 grow overflow-hidden rounded-full bg-canvas">
                  <div className={`h-full rounded-full ${index ? "bg-emerald-600" : "bg-brand"}`}
                    style={{ width: count / max * 100 + "%" }} />
                </div>
                <span className="min-w-8 text-right">{number(count)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AnalyticsPanel({ rows }: { rows: Channel[] | null }) {
  const total = totals(rows ?? []);
  const cards = [
    { label: "Visitas", value: number(total.visits), icon: MousePointerClick },
    { label: "Visitas convertidas", value: number(total.converted), icon: Goal },
    { label: "Metas atribuídas", value: number(total.goals), icon: Target },
    { label: "Taxa de conversão", value: rate(total), icon: ChartColumn },
  ];
  return (
    <div className="space-y-7 tabular-nums">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Visitas e conversões</h1>
        <p className="mt-2 text-muted">Todo o período · Cada sessão com pelo menos uma meta atribuída conta como uma visita convertida.</p>
      </div>
      {!rows ? (
        <div role="alert" className={panel}>
          Não foi possível consultar os indicadores.{" "}
          <form className="inline"><button className="font-semibold text-action underline">Tentar novamente</button></form>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(({ label, value, icon: Icon }, i) => (
              <div key={label} className={i === 3 ? "rounded-panel bg-brand p-5 text-white sm:p-6" : panel}>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Icon size={18} className={i === 3 ? "text-emerald-300" : "text-action"} />{label}
                </p>
                <p className="mt-4 text-3xl font-semibold tracking-tight wrap-anywhere">{value}</p>
              </div>
            ))}
          </div>
          {!total.visits ? (
            <p className={panel}>Ainda não há visitas registradas. Os resultados por canal aparecerão aqui.</p>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-[2fr_3fr]">
              <Chart rows={rows} />
              <section className={panel + " min-w-0"}>
                <h2 className="text-xl font-semibold">Resultados por origem</h2>
                <dl className="mt-5 divide-y divide-line sm:hidden">
                  {rows.map(row => (
                    <div key={row.channel} className="py-3">
                      <dt className="font-semibold">{row.channel}</dt>
                      <dd className="mt-2 grid grid-cols-2 gap-2 text-sm">
                        <span>Visitas {number(row.visits)}</span>
                        <span>Convertidas {number(row.converted)}</span>
                        <span>Metas {number(row.goals)}</span>
                        <span className="font-semibold text-action">Taxa {rate(row)}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 hidden overflow-x-auto sm:block" tabIndex={0} role="region" aria-label="Tabela por origem">
                  <table className="w-full text-right text-sm whitespace-nowrap [&_th]:font-medium [&_tr>*]:px-2 [&_tr>*]:py-4 [&_tr>*:first-child]:pl-0 [&_tr>*:first-child]:text-left">
                    <thead className="text-muted"><tr>{["Origem", "Visitas", "Convertidas", "Metas", "Taxa"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                    <tbody>
                      {rows.map(row => (
                        <tr key={row.channel} className="border-t border-line">
                          <th scope="row">{row.channel}</th><td>{number(row.visits)}</td>
                          <td>{number(row.converted)}</td><td>{number(row.goals)}</td>
                          <td className="font-semibold text-action">{rate(row)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
