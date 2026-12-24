"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SlidersHorizontal, Search, X } from "lucide-react";
import {
  defaults,
  organize,
  sorts,
  dates,
  statuses,
  amounts,
  type Filters,
  type Row,
} from "../../lib/portfolio";
import { categories, priorities } from "../../lib/goals";
import { GoalCard } from "./GoalCard";

const options = {
  sort: sorts,
  date: dates,
  amount: amounts,
  category: categories,
  priority: priorities,
  status: statuses,
  favorite: { "1": "Só favoritas" },
};
const labels = {
  q: "Busca",
  sort: "Ordenar por",
  date: "Prazo",
  amount: "Valor objetivo",
  category: "Categoria",
  priority: "Prioridade",
  status: "Situação",
  favorite: "Favoritas",
  low: "Progresso mínimo (%)",
  high: "Progresso máximo (%)",
  from: "De",
  to: "Até",
  year: "Ano",
  min: "Mínimo (R$)",
  max: "Máximo (R$)",
};
type Field = keyof Filters;
const pageSize = 12;
function restore(key: string) {
  const value = { ...defaults };
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    for (const field of Object.keys(defaults) as Field[]) {
      const raw = stored[field];
      if (field === "q" || typeof raw !== "string" || raw.length > 24) continue;
      if (field in options && !Object.hasOwn(options[field as keyof typeof options], raw)) continue;
      value[field] = raw;
    }
  } catch {
    /* Navegação sem armazenamento. */
  }
  return value;
}

export function Explorer({ goals, today, scope }: { goals: Row[]; today: string; scope: string }) {
  const key = "mc:organization:1:" + scope;
  const [filters, set] = useState(defaults);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const [expanded, toggle] = useState(false);
  const [limit, show] = useState(pageSize);
  useEffect(() => {
    const frame = requestAnimationFrame(() => set(restore(key)));
    return () => cancelAnimationFrame(frame);
  }, [key]);
  const { rows, error } = useMemo(() => organize(goals, filters, today), [goals, filters, today]);
  function update(next: Filters) {
    set(next);
    show(pageSize);
    if (next.q !== filters.q && next.q) return;
    try {
      localStorage.setItem(key, JSON.stringify({ ...next, q: "" }));
    } catch {
      /* Somente em memória. */
    }
  }
  function change(field: Field, value: string) {
    const next = { ...filters, [field]: value };
    if (field === "date") Object.assign(next, { from: "", to: "", year: "" });
    if (field === "amount") Object.assign(next, { min: "", max: "" });
    update(next);
  }
  const props = (field: Field) => ({
    value: filters[field],
    onChange: (e: { target: { value: string } }) => change(field, e.target.value),
  });
  const select = (field: keyof typeof options) => (
    <label key={field}>
      {labels[field]}
      <select {...props(field)}>
        {field !== "sort" && <option value="">Todos</option>}
        {Object.entries(options[field]).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
  const input = (field: Field, type = "text") => (
    <label>
      {labels[field]}
      <input
        type={type}
        {...props(field)}
        inputMode={type === "text" ? "decimal" : undefined}
        maxLength={24}
        {...(type === "number" ? { min: 0, max: 100, step: 0.01 } : {})}
      />
    </label>
  );
  const active = (Object.keys(filters) as Field[]).filter((k) => k !== "sort" && filters[k]);
  const groups = active.filter((k) => !["min", "max", "from", "to", "year", "q"].includes(k));
  return (
    <section className="mt-8" aria-labelledby="my-goals">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="my-goals" className="text-2xl font-semibold">
          Minhas metas
        </h2>
        <span className="text-sm text-muted" role="status">
          {rows.length} de {goals.length} metas
        </span>
      </div>
      <div className="tools mt-4 grid grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-[1fr_14rem_auto]">
        <label className="relative self-end max-sm:col-span-2">
          <span className="sr-only">Buscar por nome</span>
          <Search className="absolute top-3.5 left-3 text-muted" size={18} />
          <input
            type="search"
            className="pl-10!"
            placeholder="Buscar por nome"
            maxLength={80}
            {...props("q")}
          />
        </label>
        {select("sort")}
        <button
          className="control h-11 bg-surface"
          ref={toggleButton}
          aria-expanded={expanded}
          aria-controls="criteria"
          onClick={() => toggle(!expanded)}
        >
          <SlidersHorizontal size={17} />
          Filtros {groups.length || ""}
        </button>
      </div>
      <div
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            toggle(false);
            toggleButton.current?.focus();
          }
        }}
        hidden={!expanded}
        id="criteria"
        className="tools panel mt-4"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {select("date")}
          {filters.date === "specific" && input("year")}
          {filters.date === "range" && (
            <>
              {input("from", "date")}
              {input("to", "date")}
            </>
          )}
          {select("amount")}
          {filters.amount === "range" && (
            <>
              {input("min")}
              {input("max")}
            </>
          )}
          {select("category")}
          {select("priority")}
          {select("status")}
          {input("low", "number")}
          {input("high", "number")}
          <label className="flex items-center gap-2 self-end py-3">
            <input
              type="checkbox"
              checked={!!filters.favorite}
              onChange={(e) => change("favorite", e.target.checked ? "1" : "")}
            />{" "}
            Só favoritas
          </label>
        </div>
        <button
          className="control mt-4 bg-brand text-white"
          onClick={() => {
            toggle(false);
            toggleButton.current?.focus();
            toggleButton.current?.scrollIntoView({ block: "center" });
          }}
        >
          Ver resultados ({rows.length})
        </button>
      </div>
      {(active.length > 0 || filters.sort !== defaults.sort) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {active.map((k) => {
            const v = filters[k];
            const caption =
              (options[k as keyof typeof options] as Record<string, string>)?.[v] ??
              (k === "from" || k === "to" ? v.split("-").reverse().join("/") : v);
            return (
              <button
                key={k}
                className="chip"
                onClick={() => change(["year", "from", "to"].includes(k) ? "date" : k, "")}
                aria-label={"Remover " + labels[k] + ": " + caption}
              >
                <span className="wrap-anywhere">
                  {labels[k]} · {caption}
                </span>
                <X size={15} className="shrink-0" />
              </button>
            );
          })}
          <button className="p-2 font-semibold text-action underline" onClick={() => update(defaults)}>
            Limpar tudo
          </button>
        </div>
      )}
      {error ? (
        <p className="panel mt-5" role="alert">
          {error}
        </p>
      ) : !rows.length ? (
        <div className="panel mt-5 text-center">
          <h3 className="font-semibold">Nenhuma meta encontrada</h3>
          <p>Experimente outro nome ou amplie os filtros.</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rows.slice(0, limit).map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
      {rows.length > limit && (
        <button className="control mt-4" onClick={() => show(limit + pageSize)}>
          Mostrar mais metas
        </button>
      )}
    </section>
  );
}
