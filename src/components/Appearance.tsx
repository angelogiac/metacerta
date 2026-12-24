"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export function Appearance() {
  const [theme, choose] = useState("system");
  useEffect(() => {
    const id = requestAnimationFrame(() => choose(document.documentElement.dataset.theme ?? "system"));
    return () => cancelAnimationFrame(id);
  }, []);
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <label className="relative grid size-10 place-items-center rounded-xl border border-line focus-within:ring-2">
      <Icon size={18} aria-hidden />
      <span aria-hidden className="text-[10px] md:hidden">Tema</span>
      <select
        aria-label="Tema de aparência" title="Alterar tema"
        className="absolute inset-0 w-full cursor-pointer bg-surface opacity-0"
        value={theme}
        onChange={(e) => {
          const value = e.target.value;
          document.documentElement.dataset.theme = value;
          choose(value);
          try {
            localStorage.setItem("mc:theme", value);
          } catch {
            /* Só nesta página. */
          }
        }}
      >
        <option value="system">Usar tema do dispositivo</option>
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
      </select>
    </label>
  );
}
