"use client";

import { useRef, useState, useTransition } from "react";
import { Pencil, LoaderCircle, Star, Trash2, X } from "lucide-react";
import { changeGoal, changeContribution } from "../../app/metas/[id]/actions";
import { formatAmount, brazilDate, type Goal } from "../../lib/goals";
import { GoalForm } from "./GoalForm";

type Entry = { id: string; description: string | null; amount_cents: number; occurred_on: string };

export function Favorite({ goal, compact = false }: { goal: Goal; compact?: boolean }) {
  const [pending, start] = useTransition();
  const [failed, fail] = useState(false);
  return (
    <button
      className={compact
        ? "relative z-10 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-canvas aria-pressed:bg-[light-dark(#fff7e6,#413422)] aria-pressed:text-[light-dark(#a84a00,#ffca68)] motion-safe:active:scale-90"
        : "relative z-10 shrink-0 rounded-lg p-2 text-action hover:bg-canvas"}
      aria-busy={pending}
      disabled={pending}
      aria-label={"Meta favorita: " + goal.name}
      title={goal.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      aria-pressed={!!goal.favorite}
      onClick={() =>
        start(async () => {
          const data = new FormData();
          data.set("version", goal.updated_at ?? "");
          data.set("previousDeadline", goal.deadline);
          if (!goal.favorite) data.set("favorite", "on");
          try {
            fail(!!(await changeGoal(goal.id, "favorite", data)).error);
          } catch {
            fail(true);
          }
        })
      }
    >
      {compact && pending ? <LoaderCircle size={18} className="motion-safe:animate-spin" /> : <Star size={20} fill={goal.favorite ? "currentColor" : "none"} />}
      {failed && (
        <span role="alert" className="absolute top-full right-0 w-44 rounded-lg border border-line bg-surface p-2 text-xs text-action shadow-panel">
          Não foi possível atualizar. Tente novamente.
        </span>
      )}
    </button>
  );
}

export function Manage(props: { goal: Goal } | { goalId: string; item: Entry }) {
  const goal = "goal" in props ? props.goal : undefined;
  const item = "item" in props ? props.item : undefined;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, set] = useState("");
  const [error, report] = useState("");
  const [pending, start] = useTransition();
  const remove = mode === "Excluir";
  const name = goal?.name ?? (item && "aporte de R$ " + formatAmount(item.amount_cents) + " de " + item.occurred_on.split("-").reverse().join("/"));
  function close() {
    dialog.current?.close();
  }
  return (
    <div className="flex flex-wrap gap-1">
      {["Editar", "Excluir"].map((action) => (
        <button
          key={action}
          className={goal ? "control border-transparent text-muted hover:border-line hover:bg-surface" : "control px-2! gap-1!"}
          aria-label={action + " " + name}
          onClick={() => {
            report("");
            set(action);
            dialog.current?.showModal();
            requestAnimationFrame(() =>
              dialog.current?.querySelector<HTMLElement>("input:not([type=hidden]), button")?.focus(),
            );
          }}
        >
          {action === "Editar" ? <Pencil size={16} /> : <Trash2 size={16} />}
          <span className={goal ? undefined : "text-xs"}>{action}</span>
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-label={mode + " " + name}
        onClose={() => set("")}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        {mode && goal && !remove ? (
          <GoalForm goal={goal} close={close} />
        ) : (
          mode && (
            <form
              className="space-y-4 p-6"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                if (goal) {
                  form.set("version", goal.updated_at ?? "");
                  form.set("previousDeadline", goal.deadline);
                }
                if (pending) return;
                start(async () => {
                  try {
                    const message =
                      "goal" in props
                        ? (await changeGoal(props.goal.id, "remove", form)).error
                        : await changeContribution(props.goalId, props.item.id, form);
                    if (message) return report(message);
                    close();
                  } catch {
                    report("Confira sua conexão e atualize a página.");
                  }
                });
              }}
            >
              <h2 className="text-xl font-semibold wrap-anywhere">
                {mode} {name}
                {remove && "?"}
              </h2>
              {remove ? (
                <>
                  <input type="hidden" name="confirm" value={goal?.id ?? item?.id} />
                  <p>
                    {goal
                      ? "A meta e todos os aportes registrados nela serão excluídos."
                      : "Este aporte será removido do histórico e o saldo da meta será recalculado."}{" "}
                    Essa ação não pode ser desfeita.
                  </p>
                </>
              ) : (
                item && (
                  <>
                    <label>
                      Valor do aporte (R$)
                      <input
                        name="amount"
                        required
                        inputMode="decimal"
                        defaultValue={formatAmount(item.amount_cents)}
                      />
                    </label>
                    <label>
                      Data do aporte
                      <input
                        name="occurred_on"
                        type="date"
                        required
                        max={brazilDate()}
                        defaultValue={item.occurred_on}
                      />
                    </label>
                    <label>
                      Descrição (opcional)
                      <textarea name="description" maxLength={200} defaultValue={item.description ?? ""} />
                    </label>
                  </>
                )
              )}
              {error && <p role="alert">{error}</p>}
              <div className="flex flex-wrap gap-3">
                <button className="control" type="button" disabled={pending} onClick={close}>
                  <X size={16} /> Cancelar
                </button>
                <button
                  className={"control text-white " + (remove ? "bg-red-800" : "bg-brand")}
                  disabled={pending}
                >
                  {pending ? "Aguarde…" : remove ? (goal ? "Excluir meta" : "Excluir aporte") : "Salvar alterações"}
                </button>
              </div>
            </form>
          )
        )}
      </dialog>
    </div>
  );
}
