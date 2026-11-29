export function validateProductionConfig() {
  if (process.env.NODE_ENV !== "production") return;

  const required = ["DATABASE_URL", "CLERK_SECRET_KEY", "WEB_ORIGINS"];
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  }

  const origins = (process.env.WEB_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.some((origin) => !/^https:\/\//.test(origin))) {
    throw new Error("Production WEB_ORIGINS must use HTTPS URLs");
  }
}
