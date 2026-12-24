export const categories = {
  travel: "Viagem",
  home: "Moradia",
  reserve: "Reserva de emergência",
  other: "Outros",
};

export const icons = { auto: "Da categoria", plane: "Avião", home: "Casa", shield: "Escudo", target: "Alvo", car: "Carro", book: "Livro" };
export const colors = { auto: "Da categoria", green: "Verde", blue: "Azul", orange: "Laranja", purple: "Violeta" };
export const priorities = { 1: "Baixa", 2: "Média", 3: "Alta" };
export function appearance(form: FormData) {
  const icon = String(form.get("icon") ?? "auto");
  const color = String(form.get("color") ?? "auto");
  const raw = form.get("priority") ?? "2";
  if (typeof raw !== "string" || !/^[123]$/.test(raw)) return null;
  const priority = Number(raw);
  if (!Object.hasOwn(icons, icon) || !Object.hasOwn(colors, color) || !Object.hasOwn(priorities, priority)) return null;
  return { icon, color, priority, favorite: form.get("favorite") === "on" };
}

export type Goal = {
  id: string;
  priority?: number;
  favorite?: boolean;
  icon?: keyof typeof icons;
  color?: keyof typeof colors;
  created_at?: string;
  updated_at?: string;
  name: string;
  category: keyof typeof categories;
  target_amount_cents: number;
  deadline: string;
};

export function parseAmount(input: string) {
  const value = input.trim().replace(/^R\$\s*/, "");
  if (value.length > 24 || !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.replaceAll(".", "").split(",");
  const cents = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function formatAmount(cents: number | bigint) {
  const digits = String(cents).padStart(3, "0");
  const reais = BigInt(digits.slice(0, -2)).toLocaleString("pt-BR");
  return reais + "," + digits.slice(-2);
}

export function isGoalId(value: string) {
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const brazilCalendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

export function brazilDate(now = new Date()) {
  return brazilCalendar.format(now);
}

export function validateContribution(form: FormData, now = new Date()) {
  const amount = form.get("amount");
  const date = form.get("occurred_on");
  const description = form.get("description") ?? "";
  const cents = typeof amount === "string" && parseAmount(amount);
  if (!cents) {
    return { field: "amount", error: "Informe um aporte entre R$ 0,01 e R$ 90.071.992.547.409,91." };
  }
  if (typeof date !== "string" || !validDate(date) || date > brazilDate(now)) {
    return { field: "occurred_on", error: "Informe uma data válida até hoje, no horário de Brasília." };
  }
  if (typeof description !== "string" || description.length > 200 || description.includes("\0")) {
    return { field: "description", error: "Use uma descrição de até 200 caracteres." };
  }
  return { data: { amount_cents: cents, occurred_on: date, description: description.trim() || null } };
}

export function validateGoal(form: FormData, now = new Date(), previousDeadline?: string) {
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const name = field("name");
  const category = field("category");
  const amount = parseAmount(field("amount"));
  const deadline = field("deadline");

  if (!/[\p{L}\p{N}\p{S}\p{P}]/u.test(name) || name.length > 80 || /\p{Cc}/u.test(name))
    return { error: "Informe um nome de até 80 caracteres.", field: "name" } as const;
  if (!Object.hasOwn(categories, category))
    return { error: "Selecione uma categoria.", field: "category" } as const;
  if (!amount)
    return { error: "Informe um valor entre R$ 0,01 e R$ 90.071.992.547.409,91, usando vírgula para os centavos.", field: "amount" } as const;

  let today: string;
  try {
    today = new Intl.DateTimeFormat("sv-SE", { timeZone: field("timezone") }).format(now);
  } catch {
    return { error: "Não foi possível validar o fuso horário. Recarregue a página." } as const;
  }
  if (!validDate(deadline) || (deadline !== previousDeadline && deadline <= today))
    return { error: "Escolha uma data válida posterior a hoje.", field: "deadline" } as const;

  return { data: { name, category: category as Goal["category"], target_amount_cents: amount, deadline } };
}
