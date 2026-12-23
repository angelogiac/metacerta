import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function analyticsProof(key: string, visit: string, seed: string, ip: string, now = Date.now()) {
  if (key.length < 32 || !/^[0-9a-f]{64}$/.test(seed) || !isIP(ip)) return null;
  const mac = (value: string) => createHmac("sha256", key).update(value).digest("hex");
  return {
    p_binding: mac(`visit:${visit}:${seed}`),
    p_origin: mac(`limit:${Math.floor(now / 3600000)}:${ip}`),
  };
}
