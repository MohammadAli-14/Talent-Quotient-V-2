import axiosInstance from "./axios";
import { runJavaScriptInSandbox } from "./jsSandbox";

const LANGUAGE_VERSIONS = {
  javascript: { language: "javascript", version: "Browser Sandbox" },
  python: { language: "python", version: "3.8.1" },
  java: { language: "java", version: "13.0.1" },
  c: { language: "c", version: "GCC 9.2.0" },
  cpp: { language: "c++", version: "GCC 9.2.0" },
  php: { language: "php", version: "7.4.1" },
};

const REMOTE_EXECUTION_TIMEOUT_MS = 30000;

/**
 * Executes user code using the browser JS sandbox for JavaScript or the
 * authenticated backend execution proxy for python/java/c/cpp/php.
 *
 * @param {string} language - programming language
 * @param {string} code - source code to execute
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export async function executeCode(language, code) {
  if (!LANGUAGE_VERSIONS[language]) {
    return {
      success: false,
      error: `Unsupported language: ${language}`,
    };
  }

  if (language === "javascript") {
    return runJavaScriptInSandbox(code);
  }

  try {
    const response = await axiosInstance.post(
      "/execute",
      { language, code },
      { timeout: REMOTE_EXECUTION_TIMEOUT_MS }
    );

    const data = response?.data;
    if (!data || typeof data.success !== "boolean") {
      return {
        success: false,
        error: "Unexpected response from execution server.",
      };
    }

    return data;
  } catch (error) {
    const serverError =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.message ||
      "Unknown execution error";

    return {
      success: false,
      output: error?.response?.data?.output || "",
      error: serverError,
    };
  }
}

/**
 * Preserved for backwards compatibility with existing callers; does not retry
 * so quota-capped remote runners are not burned on code/compile errors.
 */
export async function executeCodeWithRetry(language, code) {
  return executeCode(language, code);
}

/**
 * Simplified entry point used by ProblemPage.jsx.
 */
export async function executeCodeForUI(language, code) {
  return executeCode(language, code);
}

export default {
  executeCode,
  executeCodeWithRetry,
  executeCodeForUI,
  LANGUAGE_VERSIONS,
};
