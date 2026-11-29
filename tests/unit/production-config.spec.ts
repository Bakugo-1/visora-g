import { afterEach, describe, expect, it } from "vitest";

function validateProductionEnvironment(env: Record<string, string | undefined>) {
  if (env.NODE_ENV !== "production") return;
  const required = ["DATABASE_URL", "CLERK_SECRET_KEY", "WEB_ORIGINS"];
  const missing = required.filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  const origins = (env.WEB_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean);
  if (origins.some((origin) => !/^https:\/\//.test(origin))) throw new Error("Production WEB_ORIGINS must use HTTPS URLs");
}

afterEach(() => undefined);

describe("production environment validation", () => {
  it("allows development without production secrets", () => {
    expect(() => validateProductionEnvironment({ NODE_ENV: "development" })).not.toThrow();
  });

  it("rejects incomplete production configuration", () => {
    expect(() => validateProductionEnvironment({ NODE_ENV: "production" })).toThrow(/Missing required/);
  });

  it("rejects HTTP origins in production", () => {
    expect(() => validateProductionEnvironment({ NODE_ENV: "production", DATABASE_URL: "postgres://db", CLERK_SECRET_KEY: "secret", WEB_ORIGINS: "http://localhost:3000" })).toThrow(/HTTPS/);
  });
});
