import { Target } from "lucide-react";

export const metadata = { title: "Nova meta" };

export default function NewGoal() {
  return (
    <section className="rounded-panel border border-line bg-surface p-8 shadow-panel">
      <Target className="size-10 text-action" />
      <h1 className="mt-6 text-2xl font-semibold">Nova meta</h1>
      <p className="mt-3 text-muted">O cadastro de metas estará disponível em breve. Aqui você poderá definir um objetivo, um valor e um prazo.</p>
    </section>
  );
}
