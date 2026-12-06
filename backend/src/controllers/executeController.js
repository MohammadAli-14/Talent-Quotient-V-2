import {
  executeWithJudge0,
  JUDGE0_LANGUAGE_IDS,
} from "../lib/codeExecutor.js";

const MAX_CODE_BYTES = 50 * 1024;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const MAX_TRACKED_KEYS = 1000;

const requestTimestampsByUser = new Map();

function isRateLimited(userKey, now = Date.now()) {
  if (requestTimestampsByUser.size >= MAX_TRACKED_KEYS && !requestTimestampsByUser.has(userKey)) {
    requestTimestampsByUser.clear();
  }

  const timestamps = requestTimestampsByUser.get(userKey) || [];
  const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestTimestampsByUser.set(userKey, recent);
    return true;
  }

  recent.push(now);
  requestTimestampsByUser.set(userKey, recent);
  return false;
}

export async function runCode(req, res) {
  const { language, code } = req.body ?? {};

  if (typeof language !== "string" || !JUDGE0_LANGUAGE_IDS[language]) {
    return res.status(400).json({
      success: false,
      error: `Unsupported or missing language: ${String(language)}`,
    });
  }

  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({
      success: false,
      error: "Code must be a non-empty string.",
    });
  }

  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
    return res.status(413).json({
      success: false,
      error: "Code exceeds the 50 KB size limit.",
    });
  }

  const userKey = req.user?.clerkId || req.ip || "anonymous";
  if (isRateLimited(userKey)) {
    return res.status(429).json({
      success: false,
      error: "Rate limit exceeded. Please wait a minute before running more code.",
    });
  }

  const { status, result } = await executeWithJudge0(language, code);
  return res.status(status).json(result);
}
