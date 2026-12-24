"use client";
import { useSignedIn } from "./AccountNavigation";
import { Appearance } from "./Appearance";
import Link from "next/link";
import { UserRound, Target, Plus, Sparkles, LayoutGrid } from "lucide-react";

export function Header() {
  const signedIn = useSignedIn();
  return (
    <header className="border-b border-line bg-surface">
      <nav
        aria-label="Principal"
        className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-gutter py-4 text-sm font-semibold sm:gap-4"
      >
        <Link
          prefetch={false}
          href="/"
          className="mr-auto flex items-center gap-2 text-lg font-bold tracking-tight sm:text-2xl"
        >
          <Target className="size-8 rounded-xl bg-brand p-1.5 text-accent sm:size-10" />
          <span className={signedIn ? "max-[390px]:sr-only" : undefined}>MetaCerta</span>
        </Link>
        {signedIn && (
          <Link href="/dashboard" className="flex items-center gap-2 p-2 hover:underline max-md:flex-col max-md:gap-1 max-md:px-1 max-md:text-[10px]">
            <LayoutGrid size={18} />
            <span>Painel</span>
          </Link>
        )}
        <Appearance />
        {signedIn ? (
          <>
            <Link href="/planejador" prefetch={false} aria-label="Planejar com o Planejador inteligente" title="Planejador inteligente"
              className="flex min-h-10 items-center justify-center rounded-xl px-1 text-action hover:bg-emerald-50 max-md:flex-col max-md:gap-1 md:w-10">
              <Sparkles size={18} aria-hidden /><span className="text-[10px] md:hidden">Planejar</span>
            </Link>
            <Link prefetch={false} href="/conta" className="flex items-center gap-2 p-2 hover:underline max-md:flex-col max-md:gap-1 max-md:px-1 max-md:text-[10px]">
              <UserRound size={18} />
              <span>Perfil</span>
            </Link>
            <Link
              prefetch={false}
              href="/metas/nova"
              className="flex items-center gap-2 rounded-xl bg-brand p-2 text-white hover:bg-action max-sm:flex-col max-sm:gap-1 max-sm:px-1.5 max-sm:py-1 sm:px-5 sm:py-3"
            >
              <Plus size={18} /><span className="text-[10px] sm:hidden" aria-hidden>Meta</span>
              <span className="max-sm:sr-only">Nova meta</span>
            </Link>
          </>
        ) : (
          <Link
            href="/conta"
            prefetch={false}
            className="rounded-xl bg-brand px-4 py-3 text-white hover:bg-action"
          >
            Entrar
          </Link>
        )}
      </nav>
    </header>
  );
}
