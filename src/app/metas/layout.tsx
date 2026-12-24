import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export default function GoalsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-lg lg:has-[#historico]:max-w-none">
      <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 py-2 font-medium text-action hover:underline">
        <ArrowLeft size={18} /> Voltar ao painel
      </Link>
      {children}
    </div>
  );
}
