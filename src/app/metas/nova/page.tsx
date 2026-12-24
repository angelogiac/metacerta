import { financialPage } from "../../../lib/supabase/goals";
import { QueryError } from "../../../components/ui/QueryError";
import { GoalForm } from "../../../components/goals/GoalForm";

export const metadata = { title: "Nova meta" };

export default async function NewGoal() {
  if (!(await financialPage())) return <QueryError title="Nova meta" message="Não foi possível verificar sua sessão." />;
  return <GoalForm />;
}
