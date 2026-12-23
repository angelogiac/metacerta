import { createClient } from "../../lib/supabase/server";
import { channels, type Channel } from "../../lib/analytics";
import { AnalyticsPanel } from "./AnalyticsPanel";

export const metadata = { title: "Visitas e conversões" };

async function summary(): Promise<Channel[] | null> {
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("analytics_summary")
      .abortSignal(AbortSignal.timeout(5000));
    if (error || !Array.isArray(data)) return null;
    for (const row of data) {
      if (!channels.includes(row.channel) ||
          ![row.visits, row.converted, row.goals].every(n => Number.isSafeInteger(n) && n >= 0) ||
          row.converted > row.visits || row.converted > row.goals) return null;
    }
    return data;
  } catch {
    return null;
  }
}

export default async function Analytics() {
  return <AnalyticsPanel rows={await summary()} />;
}
