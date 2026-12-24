"use client";
import { Award } from "lucide-react";
import { useEffect, useState } from "react";

export function Milestones({
  items,
  scope,
  compact = false,
}: {
  compact?: boolean;
  items: readonly (readonly [string, boolean])[];
  scope: string;
}) {
  const [message, set] = useState("");
  const earned = items.filter(([, yes]) => yes).map(([label]) => label);
  const signature = JSON.stringify(earned);
  useEffect(() => {
    const key = "mc:awards:1:" + scope;
    try {
      const past = JSON.parse(localStorage.getItem(key) ?? "[]");
      const fresh = (JSON.parse(signature) as string[]).filter((name) => !past.includes(name));
      if (!fresh.length) {
        const id = requestAnimationFrame(() => set(""));
        return () => cancelAnimationFrame(id);
      }
      const frame = requestAnimationFrame(() => {
        set(
          fresh.length === 1
            ? "Conquista desbloqueada · " + fresh[0]
            : fresh.length + " novas conquistas · " + fresh[fresh.length - 1],
        );
        try {
          localStorage.setItem(key, JSON.stringify([...past, ...fresh]));
        } catch {
          /* Sem armazenamento */
        }
      });
      const timer = setTimeout(() => set(""), 5000);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    } catch {
      /* Sem persistência, não repetir avisos. */
    }
  }, [scope, signature]);
  return (
    <>
      {!compact && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer py-2 font-semibold text-action">
            Conquistas · {earned.length} de {items.length}
          </summary>
          <ul className="flex flex-wrap gap-2">
            {items.map(([label, yes]) => (
              <li key={label} className={yes ? "chip" : "control text-muted"}>
                <Award size={16} />
                <span className="sr-only">{yes ? "Alcançada" : "Pendente"}</span>
                {label}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p role="status" className="text-sm text-action">
        {message}
      </p>
    </>
  );
}
