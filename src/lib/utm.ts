const fields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
type UtmField = typeof fields[number];
type Utms = Partial<Record<UtmField, string>>;

export type FirstTouch = { kind: "direct" | "campaign"; utms: Utms };
export const firstTouchKey = "metacerta:first-touch:v1";

function normalize(value: unknown) {
  if (typeof value !== "string" || value.length > 256) return;
  const text = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._&+\-]{0,99}$/u.test(text)) return;
  // Rejeita padrões comuns de identificadores pessoais e credenciais.
  if (text.replace(/\D/g, "").length >= 9 || /^(bearer |sk[-_]|gh[pousr]_|eyJ)/i.test(text)) return;
  return text;
}

function attribution(values: (field: UtmField) => unknown): FirstTouch {
  const utms: Utms = {};
  for (const field of fields) {
    const value = normalize(values(field));
    if (value) utms[field] = value;
  }
  return { kind: Object.keys(utms).length ? "campaign" : "direct", utms };
}

export function parseFirstTouch(search: string): FirstTouch {
  const params = new URLSearchParams(search);
  return attribution(field => {
    const values = params.getAll(field);
    return values.length === 1 ? values[0] : undefined;
  });
}

export function readFirstTouch(storage: Pick<Storage, "getItem">): FirstTouch | null {
  const raw = storage.getItem(firstTouchKey);
  if (!raw) return null;
  try {
    const record = JSON.parse(raw);
    if (!record?.utms || typeof record.utms !== "object" || Array.isArray(record.utms)) return null;
    const result = attribution(field => record.utms[field]);
    return result.kind === record.kind ? result : null;
  } catch {
    return null;
  }
}

export function captureFirstTouch(search: string, browser: Pick<Window, "sessionStorage">) {
  try {
    const storage = browser.sessionStorage;
    const existing = readFirstTouch(storage);
    if (existing) return existing;
    const touch = parseFirstTouch(search);
    storage.setItem(firstTouchKey, JSON.stringify(touch));
    return touch;
  } catch {
    // Sem armazenamento, a navegação continua sem persistir a origem.
    return null;
  }
}

export function validateUtms(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const values = input as Record<string, unknown>;
  const { utms } = attribution(field => values[field]);
  return Object.keys(utms).length === Object.keys(values).length ? utms : null;
}
