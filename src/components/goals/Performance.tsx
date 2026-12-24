"use client";

import { useState } from "react";
import { calculateProgress } from "../../lib/savings";
import type { Row } from "../../lib/portfolio";

export function Performance({ goals }: { goals: Row[] }) {
  const [count, more] = useState(12);
  return (
    <>
      <h3 className="mt-6 font-semibold">Progresso de todas as metas</h3>
      <div className="mt-3 grid max-h-60 gap-4 overflow-auto text-sm sm:grid-cols-2 lg:grid-cols-3">
        {goals.slice(0, count).map((g) => {
          const p = calculateProgress(g.savings.saved, g.target_amount_cents).percent;
          return (
            <div className="wrap-anywhere" key={g.id}>
              {g.name} · {p.toLocaleString("pt-BR")}%
              <progress className="block w-full" aria-label={g.name} max={100} value={p} />
            </div>
          );
        })}
      </div>
      {goals.length > count && (
        <button className="control mt-3" onClick={() => more(count + 12)}>
          Ver mais indicadores
        </button>
      )}
    </>
  );
}
