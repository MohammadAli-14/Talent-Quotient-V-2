import { ENV } from "./env.js";

export const JUDGE0_LANGUAGE_IDS = {
  javascript: 63, // Node.js 12.14.0
  python: 71,     // Python 3.8.1
  java: 62,       // Java OpenJDK 13.0.1
  c: 50,          // C (GCC 9.2.0)
  cpp: 54,        // C++ (GCC 9.2.0)
  php: 68,        // PHP 7.4.1
};

const JUDGE0_TIMEOUT_MS = 25000;

export function encodeBase64(text) {
  return Buffer.from(text, "utf8").toString("base64");
}

export function decodeBase64(encoded) {
  if (!encoded || typeof encoded !== "string") return "";
  return Buffer.from(encoded, "base64").toString("utf8");
}

/**
 * Judge0 compiles Main.java and runs `java Main`. Starter code in problems.js
 * defines `class Solution` with `main`, so we bridge Solution -> Main when
 * no `class Main` is already present.
 */
export function prepareJavaSource(code) {
  if (/\bclass\s+Main\b/.test(code)) {
    return code;
  }

  if (!/\bclass\s+Solution\b/.test(code)) {
    return code;
  }

  const normalized = code.replace(/\bpublic\s+class\s+Solution\b/g, "class Solution");
  return `${normalized}\n\npublic class Main {\n  public static void main(String[] args) {\n    Solution.main(args);\n  }\n}\n`;
}

export function mapJudge0Result(data) {
  const stdout = decodeBase64(data?.stdout).trim();
  const stderr = decodeBase64(data?.stderr).trim();
  const compileOutput = decodeBase64(data?.compile_output).trim();
  const message = decodeBase64(data?.message).trim();
  const statusId = data?.status?.id;
  const statusDesc = data?.status?.description || "Execution error";

  if (compileOutput) {
    return {
      success: false,
      error: `Compilation error:\n${compileOutput}`,
      output: stdout,
    };
  }

  if (statusId === 5) {
    return {
      success: false,
      error: "Execution timed out (Time Limit Exceeded)",
      output: stdout,
    };
  }

  if (stderr) {
    return {
      success: false,
      error: `Runtime error:\n${stderr}`,
      output: stdout,
    };
  }

  if (statusId && statusId !== 3) {
    const detail = message || statusDesc;
    return {
      success: false,
      error: detail,
      output: stdout,
    };
  }

  return {
    success: true,
    output: stdout || "No output",
  };
}

/**
 * Executes code via Judge0 CE and normalizes the response to { success, output, error }.
 */
export async function executeWithJudge0(language, code, config = ENV) {
  const languageId = JUDGE0_LANGUAGE_IDS[language];
  if (!languageId) {
    return {
      status: 400,
      result: { success: false, error: `Unsupported language: ${language}` },
    };
  }

  if (!config.JUDGE0_API_KEY || !config.JUDGE0_API_KEY.trim()) {
    return {
      status: 503,
      result: {
        success: false,
        error: "Code execution service is not configured on the server (missing JUDGE0_API_KEY).",
      },
    };
  }

  const sourceCode = language === "java" ? prepareJavaSource(code) : code;
  const baseUrl = (
    config.JUDGE0_API_URL || "https://api.onlinecompiler.io/api/judge0"
  ).replace(/\/+$/, "");
  const endpoint = `${baseUrl}/submissions?base64_encoded=true&wait=true`;
  const apiKey = config.JUDGE0_API_KEY.trim();

  const headers = {
    "Content-Type": "application/json",
  };

  if (baseUrl.includes("rapidapi.com")) {
    headers["X-RapidAPI-Key"] = apiKey;
    headers["X-RapidAPI-Host"] = config.JUDGE0_API_HOST || "judge0-ce.p.rapidapi.com";
  } else {
    headers.Authorization = apiKey;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language_id: languageId,
        source_code: encodeBase64(sourceCode),
      }),
      signal: AbortSignal.timeout(JUDGE0_TIMEOUT_MS),
    });

    if (!response.ok) {
      let detail = `HTTP error! status: ${response.status}`;
      try {
        const errBody = await response.json();
        if (errBody?.message || errBody?.error) {
          detail += ` - ${errBody.message || errBody.error}`;
        }
      } catch {
        // Ignore unparseable error body
      }

      const mappedStatus = response.status === 429 ? 429 : 502;
      return {
        status: mappedStatus,
        result: { success: false, error: detail },
      };
    }

    const data = await response.json();
    return {
      status: 200,
      result: mapJudge0Result(data),
    };
  } catch (error) {
    const isTimeout = error?.name === "TimeoutError" || error?.name === "AbortError";
    return {
      status: isTimeout ? 504 : 502,
      result: {
        success: false,
        error: isTimeout
          ? "Code execution timed out waiting for remote runner."
          : `Execution provider error: ${error.message}`,
      },
    };
  }
}
