import path from "path";
import { fileURLToPath } from "url";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

const configDir = path.dirname(fileURLToPath(import.meta.url));
/* โหลด .env จาก root monorepo (mawell-system/.env) ก่อน แล้วค่อยโฟลเดอร์ dashboard เพื่อให้ .env.local ทับได้ */
loadEnvConfig(path.join(configDir, ".."));
loadEnvConfig(configDir);

const nextConfig: NextConfig = {
  devIndicators: false,
  output: "standalone",
  turbopack: {
    root: configDir,
  },
};

export default nextConfig;
