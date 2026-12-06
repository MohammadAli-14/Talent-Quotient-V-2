import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function readBackendPort() {
  const envPath = path.join(rootDir, "backend", ".env");
  if (!fs.existsSync(envPath)) return "3000";

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim().replace(/^export\s+/, "");
    if (key === "PORT") {
      const value = line
        .slice(eqIdx + 1)
        .trim()
        .replace(/^['"]|['"]$/g, "");
      if (/^\d+$/.test(value)) return value;
    }
  }
  return "3000";
}

function pipeWithPrefix(stream, prefix, target) {
  if (!stream) return;
  let buffer = "";
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
      buffer = "";
    }
  });
}

function terminateChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    return;
  }

  if (process.platform === "win32" && child.pid) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }

  try {
    child.kill("SIGTERM");
  } catch {
    // Ignore errors if process already exited
  }
}

const backendPort = readBackendPort();

console.log(`Frontend: http://localhost:5173`);
console.log(`Backend API: http://localhost:${backendPort}/api`);
console.log(`Health: http://localhost:${backendPort}/api/health`);

const children = new Map();
let shuttingDown = false;

function shutdown(exitCode) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children.values()) {
    terminateChild(child);
  }

  process.exit(exitCode);
}

function startService(name, prefix, command) {
  const child = spawn(command, {
    cwd: rootDir,
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  children.set(name, child);
  pipeWithPrefix(child.stdout, prefix, process.stdout);
  pipeWithPrefix(child.stderr, prefix, process.stderr);

  child.on("error", (err) => {
    console.error(`${prefix} Failed to start: ${err.message}`);
    shutdown(1);
  });

  child.on("close", (code, signal) => {
    if (shuttingDown) return;

    if (code !== 0) {
      console.error(
        `[dev] ${name} exited unexpectedly (${signal ? `signal ${signal}` : `code ${code}`}). Shutting down...`
      );
      shutdown(typeof code === "number" && code !== 0 ? code : 1);
      return;
    }

    const allExited = [...children.values()].every(
      (proc) => proc.exitCode !== null || proc.signalCode !== null
    );
    if (allExited) {
      shutdown(0);
    }
  });

  return child;
}

startService("backend", "[backend]", "npm run dev --prefix backend");
startService("frontend", "[frontend]", "npm run dev --prefix frontend");

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
process.on("exit", () => {
  for (const child of children.values()) {
    terminateChild(child);
  }
});
