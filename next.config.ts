import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_NEON_AUTH_ENABLED: process.env.NEON_AUTH_BASE_URL ? "true" : "false" },
  devIndicators: false,
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
export default config;
