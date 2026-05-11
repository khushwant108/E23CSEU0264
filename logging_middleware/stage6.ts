/**
 * Stage 6 — Priority-sorted notification fetcher.
 *
 * Fetches notifications from the evaluation service, applies a weighted
 * priority sort (Placement > Result > Event) with a secondary sort by
 * Timestamp (newest first), and returns the top 10 results.
 *
 * Log() is called at the start and end of the script as required.
 */

import { Log, Stack, Level, FrontendPackage } from "./logger";

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType = "Placement" | "Result" | "Event";

export interface Notification {
  ID: number;
  Type: NotificationType;
  Message: string;
  Timestamp: string; // ISO-8601 date string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const NOTIFICATIONS_ENDPOINT =
  "http://4.224.186.213/evaluation-service/notifications";

/** Higher weight = higher priority in the sorted output */
const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

const TOP_N = 10;

// ─── Priority Sort Algorithm ──────────────────────────────────────────────────

/**
 * sortByPriority — sorts an array of Notifications using:
 *   1. Primary  : Type weight (Placement > Result > Event)
 *   2. Secondary: Timestamp  (newest first)
 *
 * The original array is NOT mutated.
 */
export function sortByPriority(notifications: Notification[]): Notification[] {
  return [...notifications].sort((a, b) => {
    // Primary: type weight (descending)
    const weightDiff = TYPE_WEIGHT[b.Type] - TYPE_WEIGHT[a.Type];
    if (weightDiff !== 0) return weightDiff;

    // Secondary: timestamp (descending — newest first)
    return (
      new Date(b.Timestamp).getTime() - new Date(a.Timestamp).getTime()
    );
  });
}

/**
 * getTopNotifications — fetches all notifications, applies the priority
 * algorithm, and returns the top N results.
 */
export async function getTopNotifications(
  topN: number = TOP_N
): Promise<Notification[]> {
  const token = process.env.BEARER_TOKEN ?? "";

  const response = await fetch(NOTIFICATIONS_ENDPOINT, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Evaluation service responded with HTTP ${response.status}: ${response.statusText}`
    );
  }

  const notifications: Notification[] = await response.json();
  const sorted = sortByPriority(notifications);
  return sorted.slice(0, topN);
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

(async () => {
  // ── Log: script start ──────────────────────────────────────────────────────
  await Log(
    Stack.Backend,
    Level.Info,
    FrontendPackage.Api,
    "stage6: Starting priority notification fetch"
  );

  try {
    const topNotifications = await getTopNotifications(TOP_N);

    console.log(`\nTop ${TOP_N} Notifications (by priority):\n`);
    topNotifications.forEach((n, idx) => {
      console.log(
        `${idx + 1}. [${n.Type.padEnd(9)}] [${n.Timestamp}] (ID: ${n.ID}) — ${n.Message}`
      );
    });

    // ── Log: script end (success) ──────────────────────────────────────────
    await Log(
      Stack.Backend,
      Level.Info,
      FrontendPackage.Api,
      `stage6: Successfully fetched and ranked ${topNotifications.length} notifications`
    );
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Unknown error occurred";

    console.error("[stage6] Error:", errorMessage);

    // ── Log: script end (failure) ──────────────────────────────────────────
    await Log(
      Stack.Backend,
      Level.Error,
      FrontendPackage.Api,
      `stage6: Failed to fetch/rank notifications — ${errorMessage}`
    );

    process.exit(1);
  }
})();
