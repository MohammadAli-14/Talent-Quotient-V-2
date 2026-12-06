import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const ENV = {
  PORT: process.env.PORT || 3000,
  DB_URL: process.env.DB_URL,
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URL:
    process.env.CLIENT_URL ||
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173"),
  SERVE_FRONTEND: process.env.SERVE_FRONTEND || "false",
  ALLOWED_ORIGIN_REGEX: process.env.ALLOWED_ORIGIN_REGEX,
  INNGEST_EVENT_KEY: process.env.INNGEST_EVENT_KEY,
  INNGEST_SIGNING_KEY: process.env.INNGEST_SIGNING_KEY,
  STREAM_API_KEY: process.env.STREAM_API_KEY,
  STREAM_API_SECRET: process.env.STREAM_API_SECRET,
  CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY,
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  JUDGE0_API_KEY: process.env.JUDGE0_API_KEY,
  JUDGE0_API_URL:
    process.env.JUDGE0_API_URL || "https://api.onlinecompiler.io/api/judge0",
  JUDGE0_API_HOST:
    process.env.JUDGE0_API_HOST || "judge0-ce.p.rapidapi.com",
};

/**
 * Parses a comma-separated list of client origins into normalized origin strings.
 * Throws on malformed or non-HTTP(S) URLs so origin mismatches fail at boot.
 */
export function parseAllowedOrigins(rawClientUrl) {
  const origins = new Set();
  if (!rawClientUrl || typeof rawClientUrl !== "string") {
    return origins;
  }

  for (const rawEntry of rawClientUrl.split(",")) {
    const entry = rawEntry.trim();
    if (!entry) continue;

    let parsed;
    try {
      parsed = new URL(entry);
    } catch {
      throw new Error(`Invalid origin in CLIENT_URL: "${entry}"`);
    }

    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.origin === "null"
    ) {
      throw new Error(`Invalid origin protocol in CLIENT_URL: "${entry}"`);
    }

    origins.add(parsed.origin);
  }

  return origins;
}

/**
 * Validates required backend environment variables at startup.
 */
export function validateEnv(config = ENV) {
  const required = [
    "DB_URL",
    "CLERK_PUBLISHABLE_KEY",
    "CLERK_SECRET_KEY",
    "STREAM_API_KEY",
    "STREAM_API_SECRET",
  ];

  const missing = required.filter(
    (key) => typeof config[key] !== "string" || !config[key].trim()
  );

  if (
    config.NODE_ENV === "production" &&
    config.SERVE_FRONTEND !== "true" &&
    (typeof config.CLIENT_URL !== "string" || !config.CLIENT_URL.trim())
  ) {
    missing.push("CLIENT_URL");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}`
    );
  }

  if (typeof config.CLIENT_URL === "string" && config.CLIENT_URL.trim()) {
    parseAllowedOrigins(config.CLIENT_URL);
  }

  if (
    typeof config.ALLOWED_ORIGIN_REGEX === "string" &&
    config.ALLOWED_ORIGIN_REGEX.trim()
  ) {
    try {
      new RegExp(config.ALLOWED_ORIGIN_REGEX);
    } catch (error) {
      throw new Error(
        `Invalid ALLOWED_ORIGIN_REGEX pattern: ${error.message}`
      );
    }
  }

  if (!config.INNGEST_EVENT_KEY || !config.INNGEST_SIGNING_KEY) {
    console.warn(
      "⚠️ INNGEST_EVENT_KEY or INNGEST_SIGNING_KEY is not set; JIT auth provisioning remains active, but Inngest Cloud webhooks may not authenticate."
    );
  }

  if (!config.JUDGE0_API_KEY) {
    console.warn(
      "⚠️ JUDGE0_API_KEY is not set; /api/execute will return 503 for remote languages until configured."
    );
  }
}