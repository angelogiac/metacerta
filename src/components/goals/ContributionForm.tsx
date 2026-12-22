"use client";

import { useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { registerContribution } from "../../app/metas/[id]/actions";
import { brazilDate, formatAmount, parseAmount, validateContribution } from "../../lib/goals";

const input = "mt-1.5 block w-full min-w-0 rounded-xl border border-muted/60 bg-surface px-3 py-3 text-base font-normal";
const button = "rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-action disabled:cursor-wait disabled:opacity-70";

export function ContributionForm({ goalId }: { goalId: string }) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  const lock = useRef(false);

  function close() {
    setDate("");
    setError("");
    requestAnimationFrame(() => trigger?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const result = validateContribution(values);
    if (!result.data) {
      setError(result.error);
      form.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
      return;
    }

    lock.current = true;
    setPending(true);
    setError("");
    try {
      const response = await registerContribution(goalId, values);
      if (response.error) setError(response.error);
      else if (response.success) {
        setSuccess(true);
        close();
      }
    } catch {
      setError("Falha de conexão. Confira o saldo antes de reenviar o aporte.");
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
          setDate(brazilDate());
        }}>
        <Plus className={date ? "rotate-45" : ""} size={20} /> Registrar aporte
      </button>
      <div role="status">
        {success && <p className="mt-4 rounded-xl bg-emerald-50 p-4 font-medium text-action">Aporte registrado com sucesso!</p>}
      </div>
      <div id="contribution">
        {date && (
          <form method="post" noValidate onSubmit={submit} className="mt-3 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
            <fieldset disabled={pending} className="min-w-0 space-y-4 text-sm font-semibold">
              <p className="font-normal text-muted">Registre quanto você economizou. Nenhuma transferência bancária será feita.</p>
              <label className="block">Valor do aporte (R$)
                <input className={input} name="amount" inputMode="decimal" required placeholder="0,00"
                  onBlur={({ target }) => {
                    const cents = parseAmount(target.value);
                    if (cents) target.value = formatAmount(cents);
                  }} />
              </label>
              <label className="block">Data da movimentação
                <input className={input} type="date" name="occurred_on" required defaultValue={date} max={date} />
              </label>
              <label className="block">Descrição (opcional)
                <textarea className={input} name="description" rows={2} maxLength={200} placeholder="Até 200 caracteres" />
              </label>
              {error && <p role="alert" className="text-red-800">{error}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={button + " grow"}>{pending ? "Salvando…" : "Confirmar aporte"}</button>
                <button type="button" className="grow rounded-xl border border-line px-4 py-3 hover:bg-canvas" onClick={close}>Cancelar</button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </section>
  );
}
