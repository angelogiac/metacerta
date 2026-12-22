import type { NextConfig } from "next";

const devHost = process.env.METACERTA_DEV_HOST;

const config: NextConfig = {
  allowedDevOrigins: devHost ? [devHost] : [],
};

export default config;
