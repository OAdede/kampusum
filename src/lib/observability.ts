import "server-only";

import { after } from "next/server";
import {
  createCriticalAlertBody,
  normalizeCriticalAlertWebhookUrl,
} from "@/lib/critical-alert-core";

type LogValue = string | number | boolean | null | undefined;
type SafeError = {
  name?: string;
  message: string;
  code?: string;
};

const ALERT_COOLDOWN_MS = 5 * 60_000;
const ALERT_TIMEOUT_MS = 5_000;
const lastAlertAt = new Map<string, number>();
let invalidWebhookWarningShown = false;

function safeError(error: unknown): SafeError {
  if (!(error instanceof Error)) return { message: "Unknown error" };
  const cause = error.cause && typeof error.cause === "object"
    ? error.cause as { code?: unknown }
    : null;
  return {
    name: error.name,
    message: error.message.slice(0, 2000),
    ...(typeof cause?.code === "string" ? { code: cause.code } : {}),
  };
}

function scheduleCriticalAlert(event: string, timestamp: string, error?: SafeError) {
  const configuredWebhook = process.env.ERROR_ALERT_WEBHOOK_URL;
  const webhookUrl = normalizeCriticalAlertWebhookUrl(configuredWebhook);
  if (!webhookUrl) {
    if (configuredWebhook && !invalidWebhookWarningShown) {
      invalidWebhookWarningShown = true;
      console.warn(JSON.stringify({
        timestamp,
        level: "warn",
        event: "observability.invalid_alert_webhook",
      }));
    }
    return;
  }

  const now = Date.now();
  const previousAlertAt = lastAlertAt.get(event) ?? 0;
  if (now - previousAlertAt < ALERT_COOLDOWN_MS) return;
  lastAlertAt.set(event, now);

  const alertBody = createCriticalAlertBody({
    event,
    timestamp,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown",
    error: error
      ? {
          ...(error.name ? { name: error.name } : {}),
          ...(error.code ? { code: error.code } : {}),
        }
      : undefined,
  });

  try {
    after(async () => {
      try {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(alertBody),
          signal: AbortSignal.timeout(ALERT_TIMEOUT_MS),
          cache: "no-store",
        });
        if (!response.ok) {
          console.warn(JSON.stringify({
            timestamp: new Date().toISOString(),
            level: "warn",
            event: "observability.alert_delivery_failed",
            status: response.status,
          }));
        }
      } catch (deliveryError) {
        console.warn(JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "warn",
          event: "observability.alert_delivery_failed",
          error: safeError(deliveryError),
        }));
      }
    });
  } catch {
    // Maintenance scripts can call this logger outside a Next.js request.
    // Console logging remains authoritative in that environment.
    console.warn(JSON.stringify({
      timestamp,
      level: "warn",
      event: "observability.alert_schedule_unavailable",
      sourceEvent: event,
    }));
  }
}

export function logServerEvent(
  level: "info" | "warn" | "error",
  event: string,
  fields: Record<string, LogValue> = {},
  error?: unknown,
) {
  const timestamp = new Date().toISOString();
  const normalizedError = error === undefined ? undefined : safeError(error);
  const payload = JSON.stringify({
    timestamp,
    level,
    event,
    ...fields,
    ...(normalizedError === undefined ? {} : { error: normalizedError }),
  });
  if (level === "error") {
    console.error(payload);
    scheduleCriticalAlert(event, timestamp, normalizedError);
  }
  else if (level === "warn") console.warn(payload);
  else console.info(payload);
}
