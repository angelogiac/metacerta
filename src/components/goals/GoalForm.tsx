"use client";

import { changeGoal } from "../../app/metas/[id]/actions";
import { icons, colors, priorities, type Goal } from "../../lib/goals";
import { visitId } from "../../lib/analytics";
import { useFormError } from "./useFormError";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle, Target } from "lucide-react";
import { createGoal } from "../../app/metas/nova/actions";
import { categories, formatAmount, parseAmount, validateGoal } from "../../lib/goals";
import { ensureVisitor } from "../../lib/supabase/client";

const input = "mt-1.5 block w-full min-w-0 rounded-xl border border-muted/80 bg-surface px-3 py-3 text-base font-normal";

export function GoalForm({ goal, close }: { goal?: Goal; close?: () => void }) {
  const lock = useRef(false);
  const [mountedForm, setMountedForm] = useState<HTMLFormElement | null>(null);
  const [pending, setPending] = useState(false);
  const { error, setError, setInvalid, clearError, fieldProps } = useFormError();
  const [id, setId] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    values.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    const result = validateGoal(values, new Date(), goal?.deadline);
    if (!result.data) {
      setInvalid(result.field);
      setError(result.error);
      if (result.field) form.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
      return;
    }
    lock.current = true;
    setPending(true);
    clearError();
    try {
      if (goal) {
        const result = await changeGoal(goal.id, "edit", values);
        if (result.error) setError(result.error);
        else close?.();
        return;
      }
      await ensureVisitor();
      const response = await createGoal(values, visitId());
      if (response.id) setId(response.id);
      else setError(response.error ?? "Não foi possível confirmar o cadastro.");
    } catch {
      setError("Não foi possível confirmar a gravação. Verifique a conexão e consulte o painel antes de tentar novamente.");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-8">
      {id ? (
        <div role="status" className="space-y-5">
          <CheckCircle className="size-10 text-action" />
          <h1 className="text-2xl font-semibold">Meta criada com sucesso!</h1>
          <Link className="inline-flex items-center gap-2 font-semibold text-action underline" href={`/metas/${id}`}>
            Ver detalhes da meta <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <form ref={setMountedForm} method="post" onSubmit={submit} aria-busy={pending} noValidate>
          <div className="mb-6 flex items-center gap-3">
            <Target className="size-11 rounded-xl bg-emerald-100 p-2 text-action" />
            {goal ? <h2 className="text-2xl font-semibold tracking-tight">Editar meta</h2> : <h1 className="text-2xl font-semibold tracking-tight">Nova meta</h1>}
          </div>
          <fieldset disabled={!mountedForm || pending} className="min-w-0 space-y-5 text-sm font-semibold">
            <label className="block">Nome da meta
              <input className={input} required {...fieldProps("name")} defaultValue={goal?.name} maxLength={80} placeholder="Ex.: Viagem internacional" />
            </label>
            <label className="block">Categoria
              <select required {...fieldProps("category")} className={input} defaultValue={goal?.category ?? ""}>
                <option value="" disabled>Selecione uma categoria</option>
                {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="relative block">Valor objetivo
              <span className="absolute bottom-3 left-3 text-base text-muted">R$</span>
              <input required className={input + " pl-12!"} {...fieldProps("amount")} defaultValue={goal && formatAmount(goal.target_amount_cents)} inputMode="decimal" placeholder="0,00"
                onBlur={({ target }) => {
                  const cents = parseAmount(target.value);
                  if (cents) target.value = formatAmount(cents);
                }} />
            </label>
            <label className="block">Data limite
              <input required className={input} {...fieldProps("deadline")} type="date" defaultValue={goal?.deadline} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>Prioridade<select className={input} name="priority" defaultValue={goal?.priority ?? 2}>
                {Object.entries(priorities).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
              <label className="flex items-center gap-2"><input type="checkbox" className="size-5 accent-action" name="favorite" defaultChecked={goal?.favorite}/> Favorita</label>
              <label>Ícone<select className={input} name="icon" defaultValue={goal?.icon}>
                {Object.entries(icons).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
              <label>Cor de destaque<select className={input} name="color" defaultValue={goal?.color}>
                {Object.entries(colors).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
            </div>
            {!goal && <p className="font-normal text-muted">Sem cadastro, o acesso depende dos cookies deste navegador. Vincule seu e-mail em Conta para acessar de outros dispositivos.</p>}
            {close && <button type="button" className="control" onClick={close}>Cancelar</button>}
            {error && <p id="form-error" role="alert" className="text-red-800">{error}</p>}
            <button type="submit" className="w-full cursor-pointer rounded-xl bg-brand p-3.5 text-base text-white hover:bg-action disabled:cursor-wait disabled:opacity-75">
              {!mountedForm ? "Carregando formulário…" : pending ? "Salvando…" : goal ? "Salvar alterações" : "Criar meta"}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
