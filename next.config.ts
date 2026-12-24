import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

const devHost = process.env.METACERTA_DEV_HOST;
// O endereço privado pode mudar ao trocar de rede. Nunca liberar a sub-rede inteira.
const localAddresses = Object.values(networkInterfaces()).flatMap((entries) =>
  (entries ?? [])
    .filter(
      (entry) =>
        entry.family === "IPv4" &&
        !entry.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address),
    )
    .map((entry) => entry.address),
);

const config: NextConfig = {
  allowedDevOrigins: [
    ...new Set([
      ...localAddresses,
      ...(devHost && !/^[0-9.]+$/.test(devHost) && !devHost.includes("*") ? [devHost] : []),
    ]),
  ],
};

export default config;
