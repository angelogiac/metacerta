"use client";

import { useState, useMemo } from "react";
import { formatAmount } from "../../lib/goals";

type Props = { daily: [string, bigint][]; today: string; target?: number; start?: string; deadline?: string };
const display = (date: string) => date.split("-").reverse().join("/");
const money = (n: bigint) => "R$ " + formatAmount(n);
const day = 86400000;

export function Evolution({ daily, today, target, start, deadline }: Props) {
  const [period, choose] = useState(0);
  const [cursor, focus] = useState<number | null>(null);
  const points = useMemo(() => {
    let balance = BigInt(0);
    const series: { date: string; value: bigint }[] = [];
    for (const [date, amount] of daily) {
      balance += amount;
      series.push({ date, value: balance });
    }
    const since = Date.parse(today) - period * day;
    if (!period || !series.length || Date.parse(series[0].date) >= since) return series;
    const first = series.findIndex((p) => Date.parse(p.date) >= since);
    const previous = series[first < 0 ? series.length - 1 : first - 1];
    const visible = first < 0 ? [] : series.slice(first);
    if (!visible.length || Date.parse(visible[0].date) > since)
      visible.unshift({ date: new Date(since).toISOString().slice(0, 10), value: previous.value });
    return visible;
  }, [daily, period, today]);
  const index = Math.min(cursor ?? points.length - 1, points.length - 1);
  const current = points[index];
  if (!current)
    return <p className="text-sm text-muted">O gráfico de evolução aparecerá após o primeiro aporte.</p>;
  const last = points[points.length - 1];
  const max = Math.max(Number(last.value), target ?? 0);
  const begin = Date.parse(points[0].date);
  const end = Math.max(begin + day, Date.parse(today));
  const x = (date: string) => 8 + (484 * (Date.parse(date) - begin)) / (end - begin);
  const y = (value: number | bigint) => 148 - (134 * Number(value)) / max;
  const timed = target && start && deadline && start < deadline && daily[0][0] >= start;
  const timedStart = start ?? today;
  const plan = (date: string) => {
    if (!target || !timed || !deadline) return BigInt(0);
    const span = BigInt((Date.parse(deadline) - Date.parse(timedStart)) / day);
    const elapsed = BigInt((Date.parse(date) - Date.parse(timedStart)) / day);
    return elapsed >= span ? BigInt(target) : (BigInt(target) * elapsed) / span;
  };
  const path =
    points.map(({ date, value }, i) => (i ? "H" + x(date) + "V" + y(value) : "M8 " + y(value))).join(" ") +
    "H492";
  return (
    <div className="tools min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Evolução do saldo</h3>
        <select
          className="w-auto!"
          aria-label="Período do gráfico"
          value={period}
          onChange={(e) => {
            choose(Number(e.target.value));
            focus(null);
          }}
        >
          <option value="0">Todo o período</option>
          <option value="30">30 dias</option>
          <option value="90">90 dias</option>
          <option value="365">1 ano</option>
        </select>
      </div>
      <p className="mt-3 text-sm text-muted wrap-anywhere">
        {display(current.date)} · <strong className="text-action">{money(current.value)}</strong>
      </p>
      <svg
        className="chart mt-3 w-full"
        viewBox="0 0 500 160"
        role="img"
        aria-label="Saldo acumulado por data de aporte"
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - bounds.left) * 500) / bounds.width;
          let lo = 0,
            hi = points.length - 1;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (x(points[mid].date) < px) lo = mid + 1;
            else hi = mid;
          }
          focus(lo && px - x(points[lo - 1].date) < x(points[lo].date) - px ? lo - 1 : lo);
        }}
      >
        {[14, 81, 148].map((v) => (
          <path key={v} d={"M8 " + v + "H492"} stroke="var(--color-line)" />
        ))}
        {target && <path d={"M8 " + y(target) + "H492"} stroke="currentColor" strokeDasharray="6 5" />}
        {timed && deadline && (
          <path
            d={
              "M8 " +
              y(plan(points[0].date)) +
              " L" +
              x(deadline < today && deadline > points[0].date ? deadline : today) +
              " " +
              y(plan(today)) +
              "H492"
            }
            fill="none"
            stroke="var(--color-muted)"
            strokeWidth="2"
            strokeDasharray="2 4"
          />
        )}
        <path fill="var(--color-accent)" opacity=".12" d={path + "V148H8Z"} />
        <path fill="none" stroke="var(--color-action)" strokeWidth="3" d={path} />
        <circle cx={x(current.date)} cy={y(current.value)} r="6" fill="var(--color-action)" />
      </svg>
      <div className="flex justify-between text-xs text-muted">
        <span>{display(points[0].date)}</span>
        <span>Hoje</span>
      </div>
      {points.length > 1 && (
        <input
          className="w-full accent-action"
          aria-label="Consultar saldo por data"
          type="range"
          min={0}
          max={points.length - 1}
          aria-valuetext={display(current.date) + " " + money(current.value)}
          value={index}
          onChange={(e) => focus(Number(e.target.value))}
        />
      )}
      {target && (
        <p className="text-xs text-muted wrap-anywhere">Tracejado · Objetivo de R$ {formatAmount(target)}</p>
      )}
      {timed && (
        <p className="mt-1 text-xs text-muted wrap-anywhere">
          Pontilhado · Plano linear com o objetivo atual em {display(current.date)} ·{" "}
          {money(plan(current.date))}
        </p>
      )}
    </div>
  );
}
