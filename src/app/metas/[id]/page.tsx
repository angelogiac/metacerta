import { notFound } from "next/navigation";
import { GoalCard } from "../../../components/goals/GoalCard";
import { goals } from "../../../data/demo";

export const metadata = { title: "Detalhes da meta" };

export default async function GoalDetails({ params }: PageProps<"/metas/[id]">) {
  const { id } = await params;
  const goal = goals.find(item => item.id === id);
  if (!goal) notFound();

  return (
    <>
      <GoalCard goal={goal} detail />
      <p className="mt-5 text-sm text-muted">Dados demonstrativos. O histórico de aportes estará disponível em breve.</p>
    </>
  );
}
