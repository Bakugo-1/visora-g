import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const normalizedApiUrl = configuredApiUrl
  ? /^https?:\/\//i.test(configuredApiUrl)
    ? configuredApiUrl
    : `${/^localhost(?::\d+)?(?:\/|$)/i.test(configuredApiUrl) || /^127\.0\.0\.1(?::\d+)?(?:\/|$)/.test(configuredApiUrl) ? "http" : "https"}://${configuredApiUrl}`
  : undefined;

const nextConfig: NextConfig = {
  // Keep the dev server's incremental output separate from `next build` output.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  env: {
    NEXT_PUBLIC_API_URL: normalizedApiUrl,
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
