const DEFAULT_TIMEOUT_MS = 3000;
const MAX_OUTPUT_LINES = 200;

/**
 * Builds the isolated iframe HTML document for executing untrusted JavaScript.
 * Escapes closing script tags so user code cannot break out of the script block.
 */
function buildSandboxHtml(runId, userCode) {
  const serializedCode = JSON.stringify(userCode).replace(/<\/script/gi, "<\\/script");
  const serializedRunId = JSON.stringify(runId);

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
<script>
(function () {
  const RUN_ID = ${serializedRunId};
  const MAX_LINES = ${MAX_OUTPUT_LINES};
  const stdoutLines = [];
  const stderrLines = [];
  let truncated = false;

  function formatValue(val) {
    if (val === null) return "null";
    if (val === undefined) return "undefined";
    if (typeof val === "string") return val;
    if (val instanceof Error) return val.stack || val.message || String(val);
    if (typeof val === "object") {
      try {
        return JSON.stringify(val);
      } catch {
        return String(val);
      }
    }
    return String(val);
  }

  function pushLine(target, args) {
    if (stdoutLines.length + stderrLines.length >= MAX_LINES) {
      truncated = true;
      return;
    }
    target.push(Array.from(args).map(formatValue).join(" "));
  }

  console.log = function () { pushLine(stdoutLines, arguments); };
  console.info = function () { pushLine(stdoutLines, arguments); };
  console.warn = function () { pushLine(stdoutLines, arguments); };
  console.error = function () { pushLine(stderrLines, arguments); };

  function finish(errorMessage) {
    if (truncated) {
      stdoutLines.push("... [output truncated at " + MAX_LINES + " lines]");
    }
    window.parent.postMessage({
      runId: RUN_ID,
      stdout: stdoutLines.join("\\n"),
      stderr: stderrLines.join("\\n"),
      error: errorMessage || null
    }, "*");
  }

  try {
    const fn = new Function(${serializedCode});
    fn();
    finish(null);
  } catch (err) {
    finish(err && (err.stack || err.message) ? (err.stack || err.message) : String(err));
  }
})();
</script>
</body>
</html>`;
}

/**
 * Executes JavaScript inside a sandboxed iframe (opaque null origin, no DOM/storage access).
 * @param {string} code
 * @param {number} timeoutMs
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export function runJavaScriptInSandbox(code, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (typeof code !== "string" || !code.trim()) {
    return Promise.resolve({
      success: false,
      error: "Code must be a non-empty string.",
    });
  }

  if (typeof document === "undefined") {
    return Promise.resolve({
      success: false,
      error: "Browser sandbox is unavailable in this environment.",
    });
  }

  return new Promise((resolve) => {
    const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";

    let settled = false;
    let timerId = null;

    const cleanup = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener("message", handleMessage);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const settle = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const handleMessage = (event) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data;
      if (!data || data.runId !== runId) return;

      const stdout = typeof data.stdout === "string" ? data.stdout.trim() : "";
      const stderr = typeof data.stderr === "string" ? data.stderr.trim() : "";

      if (data.error || stderr) {
        const errorText = [data.error, stderr].filter(Boolean).join("\n");
        settle({
          success: false,
          output: stdout,
          error: `Runtime error:\n${errorText}`,
        });
        return;
      }

      settle({
        success: true,
        output: stdout || "No output",
      });
    };

    window.addEventListener("message", handleMessage);

    timerId = setTimeout(() => {
      settle({
        success: false,
        error: `Execution timed out (${timeoutMs / 1000}s limit)`,
      });
    }, timeoutMs);

    iframe.srcdoc = buildSandboxHtml(runId, code);
    document.body.appendChild(iframe);
  });
}
