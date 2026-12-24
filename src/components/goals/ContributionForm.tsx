"use client";

import { useFormError } from "./useFormError";
import { useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { registerContribution } from "../../app/metas/[id]/actions";
import { brazilDate, formatAmount, parseAmount, validateContribution } from "../../lib/goals";

const input = "mt-1.5 block w-full min-w-0 rounded-xl border border-muted/80 bg-surface px-3 py-3 text-base font-normal";
const button = "rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-action disabled:cursor-wait disabled:opacity-70";

export function ContributionForm({ goalId }: { goalId: string }) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [date, setDate] = useState("");
  const { error, setError, setInvalid, clearError, fieldProps } = useFormError();
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  const submission = useRef("");
  const lock = useRef(false);

  function close() {
    setDate("");
    clearError();
    requestAnimationFrame(() => trigger?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    values.set("request_id", submission.current);
    const result = validateContribution(values);
    if (!result.data) {
      setInvalid(result.field);
      setError(result.error);
      form.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
      return;
    }

    lock.current = true;
    setPending(true);
    clearError();
    try {
      const response = await registerContribution(goalId, values);
      if (response.error) setError(response.error);
      else if (response.success) {
        setSuccess(true);
        close();
      }
    } catch {
      setError("Falha de conexão. Confira o histórico antes de reenviar o aporte.");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return (
    <section aria-label="Aportes" className="mt-5">
      <button ref={setTrigger} disabled={!trigger || pending} aria-expanded={!!date}
        aria-controls="contribution" className={button + " flex w-full items-center justify-center gap-2"}
        onClick={() => {
          if (date) return close();
          setSuccess(false);
          const bytes = crypto.getRandomValues(new Uint8Array(16));
          submission.current = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("")
            .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
          setDate(brazilDate());
        }}>
        <Plus className={date ? "rotate-45" : ""} size={20} /> Registrar aporte
      </button>
      <div role="status">
        {success && <p className="mt-4 rounded-xl bg-emerald-50 p-4 font-medium text-action">Aporte registrado com sucesso!</p>}
      </div>
      <div id="contribution">
        {date && (
          <form method="post" aria-busy={pending} noValidate onSubmit={submit} className="mt-3 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
            <fieldset disabled={pending} className="min-w-0 space-y-4 text-sm font-semibold">
              <p className="font-normal text-muted">Informe quanto você já guardou para esta meta. O registro atualiza o saldo sem transferir dinheiro.</p>
              <label className="block">Valor do aporte (R$)
                <input className={input} {...fieldProps("amount")} inputMode="decimal" required placeholder="0,00"
                  onBlur={({ target }) => {
                    const cents = parseAmount(target.value);
                    if (cents) target.value = formatAmount(cents);
                  }} />
              </label>
              <label className="block">Data do aporte
                <input className={input} type="date" {...fieldProps("occurred_on")} required defaultValue={date} max={date} />
              </label>
              <label className="block">Descrição (opcional)
                <textarea className={input} {...fieldProps("description")} rows={2} maxLength={200} placeholder="Até 200 caracteres" />
              </label>
              {error && <p id="form-error" role="alert" className="text-red-800">{error}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={button + " grow"}>{pending ? "Salvando…" : "Confirmar aporte"}</button>
                <button type="button" className="grow rounded-xl border border-muted/80 px-4 py-3 hover:bg-canvas" onClick={close}>Cancelar</button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </section>
  );
}
