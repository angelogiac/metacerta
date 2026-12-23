export const visitKey = "metacerta:visit:v2";

export function isVisitId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

function newVisitId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  // Em HTTP na rede local, randomUUID pode estar indisponível.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // Versão 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variante RFC 9562
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

export function visitId(create = false) {
  try {
    const stored = sessionStorage.getItem(visitKey);
    if (isVisitId(stored)) return stored;
    if (!create) return null;
    const id = newVisitId();
    sessionStorage.setItem(visitKey, id);
    return id;
  } catch {
    return null;
  }
}

export const channels = ["Instagram", "Google", "WhatsApp", "Direto", "Outros"] as const;
export type Counts = { visits: number; converted: number; goals: number };
export type Channel = Counts & { channel: typeof channels[number] };

export function totals(rows: Channel[]): Counts {
  return rows.reduce((sum, row) => ({
    visits: sum.visits + row.visits,
    converted: sum.converted + row.converted,
    goals: sum.goals + row.goals,
  }), { visits: 0, converted: 0, goals: 0 });
}

export function rate({ visits, converted }: Counts) {
  return (visits ? converted / visits : 0).toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 2 });
}
