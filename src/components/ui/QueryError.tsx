"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function QueryError({ title, message }: { title?: string; message: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <form className={title ? "rounded-panel bg-surface p-6" : "mt-3 text-sm"}
      onSubmit={event => {
        event.preventDefault();
        startTransition(() => router.refresh());
      }}>
      {title && <h1 className="mb-3 text-2xl font-semibold">{title}</h1>}
      <p role="alert">{message}</p>
      <button disabled={pending} className="mt-3 min-h-11 rounded-xl border border-action px-4 font-semibold text-action hover:bg-emerald-50 disabled:cursor-wait">
        {pending ? "Carregando…" : "Tentar novamente"}
      </button>
    </form>
  );
}
