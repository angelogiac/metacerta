import Link from "next/link";
import { ArrowDownLeft } from "lucide-react";
import { formatAmount } from "../../lib/goals";
import { authenticatedClient } from "../../lib/supabase/goals";
import { readTransactions } from "../../lib/supabase/transactions";

type Props = { goalId: string; pageParam?: string | string[] };

export async function TransactionHistory({ goalId, pageParam }: Props) {
  const page = typeof pageParam === "string" && /^[1-9]\d{0,8}$/.test(pageParam) ? Number(pageParam) : 1;
  const href = (n: number) => `/metas/${goalId}?pagina=${n}#historico`;
  const client = await authenticatedClient();
  const result = client ? await readTransactions(client, goalId, page).catch(() => null) : null;
  const link = "font-semibold text-action hover:underline";

  return (
    <section id="historico" aria-labelledby="history-title"
      className="mt-5 scroll-mt-5 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
      <h2 id="history-title" className="text-lg font-semibold tracking-tight">Histórico de movimentações</h2>
      {!result ? (
        <p role="alert" className="mt-3 text-sm">
          Não foi possível carregar o histórico. <a className={link} href={`/metas/${goalId}?pagina=${page}`}>Tentar novamente</a>
        </p>
      ) : result.outOfRange ? (
        <Link className={link} href={href(1)}>Página indisponível. Voltar ao início do histórico</Link>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">{result.count} {result.count === 1 ? "movimentação" : "movimentações"}</p>
          {!result.count && (
            <p className="mt-4 text-sm">Nenhum aporte registrado ainda. Registre seu primeiro aporte para começar a acompanhar sua evolução.</p>
          )}
          <ul className="mt-3 divide-y divide-line">
            {result.items.map(item => (
              <li key={item.id} className="flex items-center gap-3 py-4 text-sm last:pb-0">
                <ArrowDownLeft aria-hidden className="size-9 shrink-0 rounded-full bg-emerald-50 p-2 text-action" />
                <div className="flex min-w-0 grow flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="font-semibold wrap-anywhere">{item.description?.trim() || "Aporte financeiro"}</p>
                    <time className="text-muted" dateTime={item.occurred_on}>{item.occurred_on.split("-").reverse().join("/")}</time>
                  </div>
                  <strong className="text-action tabular-nums wrap-anywhere">+ R$ {formatAmount(item.amount_cents)}</strong>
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
