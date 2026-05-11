/**
 * Logging Middleware
 * A reusable TypeScript logger that ships log entries to the evaluation service.
 */

// ─── Enums ────────────────────────────────────────────────────────────────────

export enum Stack {
  Backend = "backend",
  Frontend = "frontend",
}

export enum Level {
  Debug = "debug",
  Info = "info",
  Warn = "warn",
  Error = "error",
  Fatal = "fatal",
}

/**
 * Package names valid for the "frontend" stack.
 * When logging from the backend stack this field can still be populated
 * but semantically maps to a backend module identifier.
 */
export enum FrontendPackage {
  Api = "api",
  Component = "component",
  Hook = "hook",
  Page = "page",
  State = "state",
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type LogStack = `${Stack}`;
export type LogLevel = `${Level}`;
export type LogPackage = `${FrontendPackage}`;

export interface LogPayload {
  stack: LogStack;
  level: LogLevel;
  package_name: LogPackage;
  message: string;
}

export interface LogResponse {
  success: boolean;
  message?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const LOG_ENDPOINT =
  "http://4.224.186.213/evaluation-service/logs";

// ─── Helper ───────────────────────────────────────────────────────────────────

function getBearerToken(): string {
  const token = process.env.BEARER_TOKEN;
  if (!token) {
    console.warn(
      "[logger] BEARER_TOKEN environment variable is not set. " +
        "Requests to the evaluation service may be rejected."
    );
    return "";
  }
  return token;
}

// ─── Core Export ──────────────────────────────────────────────────────────────

/**
 * Log — ships a structured log entry to the remote evaluation service.
 *
 * @param stack        Runtime origin of the log ("backend" | "frontend")
 * @param level        Severity level ("debug" | "info" | "warn" | "error" | "fatal")
 * @param package_name Source package / module ("api" | "component" | "hook" | "page" | "state")
 * @param message      Human-readable log message
 * @returns            Resolved LogResponse, or null when the request fails
 */
export async function Log(
  stack: LogStack,
  level: LogLevel,
  package_name: LogPackage,
  message: string
): Promise<LogResponse | null> {
  const payload: LogPayload = { stack, level, package_name, message };

  try {
    const response = await fetch(LOG_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getBearerToken()}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(
        `[logger] Remote service returned HTTP ${response.status}: ${response.statusText}`
      );
      return { success: false, message: response.statusText };
    }

    const data: LogResponse = await response.json();
    return data;
  } catch (err) {
    // Never let a logging failure crash the host application
    console.error("[logger] Failed to ship log entry:", err);
    return null;
  }
}

export default Log;
