import { Manage } from "./Manage";
import { QueryError } from "../ui/QueryError";
import Link from "next/link";
import { ArrowDownLeft } from "lucide-react";
import { formatAmount } from "../../lib/goals";
import type { historyPage } from "../../lib/supabase/transactions";

type Props = { goalId: string; page: number; result: Awaited<ReturnType<typeof historyPage>> };

export function TransactionHistory({ goalId, page, result }: Props) {
  const href = (n: number) => `/metas/${goalId}?pagina=${n}#historico`;
  const link = "font-semibold text-action hover:underline";

  return (
    <section id="historico" aria-labelledby="history-title"
      className="min-w-0 scroll-mt-5 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
      <h2 id="history-title" className="text-lg font-semibold tracking-tight">Histórico de aportes</h2>
      {!result ? (
        <QueryError message="Não foi possível carregar o histórico." />
      ) : result.outOfRange ? (
        <Link className={link} href={href(1)}>Página indisponível. Voltar ao início do histórico</Link>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">{result.count} {result.count === 1 ? "aporte" : "aportes"}</p>
          {!result.count && (
            <p className="mt-4 text-sm">Nenhum aporte registrado ainda. Registre seu primeiro aporte para começar a acompanhar sua evolução.</p>
          )}
          <ul className="mt-3 divide-y divide-line">
            {result.items.map(item => (
              <li key={item.id} className="flex items-center gap-3 py-4 text-sm last:pb-0">
                <ArrowDownLeft aria-hidden className="hidden size-9 shrink-0 sm:block rounded-full bg-emerald-50 p-2 text-action" />
                <div className="grid min-w-0 grow grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)] xl:grid-cols-[minmax(0,1fr)_minmax(0,auto)_auto]">
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">{item.description?.trim() || "Aporte sem descrição"}</p>
                    <time className="text-muted" dateTime={item.occurred_on}>{item.occurred_on.split("-").reverse().join("/")}</time>
                  </div>
                  <strong className="min-w-0 text-action tabular-nums wrap-anywhere max-sm:col-start-1">+ R$ {formatAmount(item.amount_cents)}</strong>
                  <div className="mt-1 sm:max-xl:col-span-2 xl:mt-0">
                    <Manage goalId={goalId} item={item} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {result.pages > 1 && (
            <nav aria-label="Páginas do histórico" className="mt-5 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm">
              {page > 1 && <Link prefetch={false} className={link} href={href(page - 1)}>Anterior</Link>}
              <span>{page} de {result.pages}</span>
              {page < result.pages && <Link prefetch={false} className={link} href={href(page + 1)}>Próxima</Link>}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
