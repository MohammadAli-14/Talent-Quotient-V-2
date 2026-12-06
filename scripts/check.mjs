import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const REQUIRED_BACKEND_KEYS = [
  "DB_URL",
  "CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "STREAM_API_KEY",
  "STREAM_API_SECRET",
];

const REQUIRED_FRONTEND_KEYS = [
  "VITE_CLERK_PUBLISHABLE_KEY",
  "VITE_API_URL",
  "VITE_STREAM_API_KEY",
];

/**
 * Parses a .env file into a Map of key -> value without ever logging values.
 */
function parseEnvFile(filePath) {
  const entries = new Map();
  if (!fs.existsSync(filePath)) {
    return { exists: false, entries };
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;

    const key = line.slice(0, eqIdx).trim().replace(/^export\s+/, "");
    let value = line.slice(eqIdx + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    entries.set(key, value);
  }

  return { exists: true, entries };
}

function collectJsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }

  return results.sort();
}

function isLocalUrl(urlString) {
  try {
    const { hostname } = new URL(urlString);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

function getCorsTestOrigin(backendEntries) {
  const rawClientUrl = backendEntries.get("CLIENT_URL");
  if (rawClientUrl) {
    for (const part of rawClientUrl.split(",")) {
      const candidate = part.trim();
      if (!candidate) continue;
      try {
        return new URL(candidate).origin;
      } catch {
        // Skip invalid entry and try next
      }
    }
  }
  return "http://localhost:5173";
}

function checkEnvPresence(label, filePath, requiredKeys) {
  const parsed = parseEnvFile(filePath);
  if (!parsed.exists) {
    console.error(`FAIL: ${label} not found (${path.relative(rootDir, filePath)})`);
    return { ok: false, parsed };
  }

  const missingKeys = requiredKeys.filter((key) => {
    const val = parsed.entries.get(key);
    return typeof val !== "string" || val.trim().length === 0;
  });

  if (missingKeys.length > 0) {
    console.error(
      `FAIL: ${label} missing required key(s): ${missingKeys.join(", ")}`
    );
    return { ok: false, parsed };
  }

  console.log(
    `PASS: ${label} has all required keys (${requiredKeys.join(", ")})`
  );
  return { ok: true, parsed };
}

async function runLiveChecks(baseUrl, corsOrigin) {
  const timeoutMs = isLocalUrl(baseUrl) ? 5000 : 10000;
  let healthRes;

  try {
    healthRes = await fetch(`${baseUrl}/api/health`, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (isLocalUrl(baseUrl)) {
      console.log(
        'INFO: Local backend not running — start with "npm run dev" first to run live HTTP checks'
      );
      return true;
    }
    console.error(
      `FAIL: Remote backend unreachable at ${baseUrl}/api/health (${err.message})`
    );
    return false;
  }

  let passed = true;

  // 1. Health endpoint
  let healthJson = null;
  try {
    healthJson = await healthRes.json();
  } catch {
    healthJson = null;
  }

  if (healthRes.status === 200 && healthJson?.db === "connected") {
    console.log(`PASS: GET ${baseUrl}/api/health -> 200 (db === "connected")`);
  } else {
    console.error(
      `FAIL: GET ${baseUrl}/api/health -> status ${healthRes.status}, db=${JSON.stringify(healthJson?.db ?? null)}`
    );
    passed = false;
  }

  // 2. Unauthenticated POST /api/sessions must return 401 JSON (not 302)
  try {
    const authRes = await fetch(`${baseUrl}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = authRes.headers.get("content-type") || "";
    const isJsonHeader = contentType.toLowerCase().includes("application/json");
    let authBodyValidJson = false;
    try {
      await authRes.json();
      authBodyValidJson = true;
    } catch {
      authBodyValidJson = false;
    }

    if (authRes.status === 401 && isJsonHeader && authBodyValidJson) {
      console.log(`PASS: Unauthenticated POST ${baseUrl}/api/sessions -> 401 JSON`);
    } else {
      console.error(
        `FAIL: Unauthenticated POST ${baseUrl}/api/sessions -> status ${authRes.status}, content-type="${contentType}" (expected 401 application/json, not 302)`
      );
      passed = false;
    }
  } catch (err) {
    console.error(
      `FAIL: POST ${baseUrl}/api/sessions request failed (${err.message})`
    );
    passed = false;
  }

  // 3. CORS preflight OPTIONS /api/sessions
  try {
    const corsRes = await fetch(`${baseUrl}/api/sessions`, {
      method: "OPTIONS",
      headers: {
        Origin: corsOrigin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type,Authorization",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const allowOrigin = corsRes.headers.get("access-control-allow-origin");

    if (
      (corsRes.status === 200 || corsRes.status === 204) &&
      allowOrigin === corsOrigin
    ) {
      console.log(
        `PASS: OPTIONS ${baseUrl}/api/sessions CORS preflight -> ${corsRes.status} (Allow-Origin: ${allowOrigin})`
      );
    } else {
      console.error(
        `FAIL: OPTIONS ${baseUrl}/api/sessions CORS preflight -> status ${corsRes.status}, access-control-allow-origin=${JSON.stringify(allowOrigin)} (expected ${corsOrigin})`
      );
      passed = false;
    }
  } catch (err) {
    console.error(
      `FAIL: OPTIONS ${baseUrl}/api/sessions request failed (${err.message})`
    );
    passed = false;
  }

  return passed;
}

async function main() {
  const args = process.argv.slice(2);
  const liveOnly = args.includes("--live-only");
  const urlArg = process.argv[2]?.startsWith("http")
    ? process.argv[2]
    : args.find((arg) => arg.startsWith("http"));

  let hasFailures = false;

  console.log("=== 1. Environment Check (key names only) ===");
  const backendEnv = checkEnvPresence(
    "backend/.env",
    path.join(rootDir, "backend", ".env"),
    REQUIRED_BACKEND_KEYS
  );
  if (!backendEnv.ok) hasFailures = true;

  const frontendEnv = checkEnvPresence(
    "frontend/.env",
    path.join(rootDir, "frontend", ".env"),
    REQUIRED_FRONTEND_KEYS
  );
  if (!frontendEnv.ok) hasFailures = true;

  if (frontendEnv.parsed.exists) {
    const feNodeEnv = frontendEnv.parsed.entries.get("NODE_ENV");
    if (feNodeEnv === "production") {
      console.warn(
        "WARN: frontend/.env sets NODE_ENV=production (can break Vite dev tooling/dependencies)"
      );
    }

    const viteApiUrl = frontendEnv.parsed.entries.get("VITE_API_URL");
    if (typeof viteApiUrl === "string" && viteApiUrl.trim().length > 0) {
      if (!viteApiUrl.trim().endsWith("/api")) {
        console.warn(
          'WARN: frontend/.env key VITE_API_URL does not end with "/api"'
        );
      }
    }
  }

  if (!liveOnly) {
    console.log("\n=== 2. Backend Syntax Check (node --check) ===");
    const backendFiles = collectJsFiles(path.join(rootDir, "backend", "src"));
    if (backendFiles.length === 0) {
      console.error("FAIL: No JS files found under backend/src");
      hasFailures = true;
    } else {
      let syntaxOk = true;
      for (const file of backendFiles) {
        const res = spawnSync(process.execPath, ["--check", file], {
          cwd: rootDir,
          encoding: "utf8",
        });
        if (res.status !== 0) {
          syntaxOk = false;
          console.error(
            `FAIL: node --check failed for ${path.relative(rootDir, file)}`
          );
          if (res.stderr) console.error(res.stderr.trim());
        }
      }
      if (syntaxOk) {
        console.log(
          `PASS: node --check passed for all ${backendFiles.length} backend/src/**/*.js files`
        );
      } else {
        hasFailures = true;
      }
    }

    console.log("\n=== 3. Frontend Build Check ===");
    const buildRes = spawnSync("npm run build --prefix frontend", {
      cwd: rootDir,
      shell: true,
      stdio: "inherit",
    });
    if (buildRes.status === 0) {
      console.log("PASS: frontend build succeeded");
    } else {
      console.error(
        `FAIL: frontend build exited with code ${buildRes.status ?? 1}`
      );
      hasFailures = true;
    }
  } else {
    console.log("\n=== 2-3. Static & Build Checks Skipped (--live-only) ===");
  }

  const port = backendEnv.parsed.entries.get("PORT")?.trim() || "3000";
  const baseUrl = (urlArg || `http://localhost:${port}`).replace(/\/+$/, "");
  const corsOrigin = getCorsTestOrigin(backendEnv.parsed.entries);

  console.log(`\n=== 4. Live Backend HTTP Checks (${baseUrl}) ===`);
  const liveOk = await runLiveChecks(baseUrl, corsOrigin);
  if (!liveOk) hasFailures = true;

  if (hasFailures) {
    console.error("\nCheck finished with failures.");
    process.exit(1);
  }

  console.log("\nAll checks passed.");
  process.exit(0);
}

main();
