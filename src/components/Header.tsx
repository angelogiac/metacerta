import Link from "next/link";
import { Target, Plus, LayoutGrid } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-line bg-surface">
      <nav aria-label="Principal" className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-gutter py-4 text-sm font-semibold sm:gap-8">
        <Link prefetch={false} href="/" className="mr-auto flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <Target className="size-8 rounded-xl bg-brand p-1.5 text-accent sm:size-10" />
          MetaCerta
        </Link>
        <Link prefetch={false} href="/dashboard" className="flex items-center gap-2 py-3 hover:underline">
          <LayoutGrid size={17} className="hidden sm:block" /> Painel
        </Link>
        <Link prefetch={false} href="/metas/nova" className="flex items-center gap-2 rounded-xl bg-brand p-3 text-white hover:bg-action sm:px-5">
          <Plus size={20} /><span className="max-sm:sr-only">Nova meta</span>
        </Link>
      </nav>
    </header>
  );
}
