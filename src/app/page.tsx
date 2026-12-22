import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Banner } from "../components/ui/Banner";

export default function Home() {
  return (
    <Banner>
      <p className="mb-6 font-semibold text-emerald-200">MetaCerta</p>
      <h1 className="max-w-lg text-4xl font-semibold tracking-tight lg:text-6xl">
        Seus objetivos,<br /> mais perto de você.
      </h1>
      <p className="my-6 max-w-sm text-emerald-50">Acompanhe suas metas financeiras e veja quanto falta para chegar lá.</p>
      <Link href="/dashboard" className="inline-flex items-center gap-3 rounded-xl bg-accent px-5 py-3 font-semibold text-brand hover:bg-emerald-300">
        Explorar painel demonstrativo <ArrowRight size={19} />
      </Link>
    </Banner>
  );
}
