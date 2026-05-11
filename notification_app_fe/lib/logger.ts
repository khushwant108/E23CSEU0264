/**
 * Shared logger utility for the frontend — thin wrapper around the
 * logging_middleware logger adapted for browser / Next.js environments.
 *
 * In a real monorepo this would be imported directly from the
 * logging_middleware package. For the purpose of this scaffold the
 * fetch logic is reproduced here so the frontend compiles without
 * requiring a local npm link.
 */

export type LogStack = "backend" | "frontend";
export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";
export type LogPackage = "api" | "component" | "hook" | "page" | "state";

export interface LogPayload {
  stack: LogStack;
  level: LogLevel;
  package_name: LogPackage;
  message: string;
}

const LOG_ENDPOINT =
  process.env.NEXT_PUBLIC_LOG_ENDPOINT ??
  "http://4.224.186.213/evaluation-service/logs";

/**
 * Log — ships a structured log entry to the evaluation service.
 * Errors are caught internally so a logging failure never crashes the UI.
 */
export async function Log(
  stack: LogStack,
  level: LogLevel,
  package_name: LogPackage,
  message: string
): Promise<void> {
  const payload: LogPayload = { stack, level, package_name, message };
  const token = process.env.NEXT_PUBLIC_BEARER_TOKEN ?? "";

  try {
    await fetch(LOG_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Silently swallow so UI is never interrupted by logging failures
    console.warn("[Log] Failed to ship log entry:", err);
  }
}

export default Log;
