import "server-only";

type LogValue = string | number | boolean | null | undefined;

function safeError(error: unknown) {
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

export function logServerEvent(
  level: "info" | "warn" | "error",
  event: string,
  fields: Record<string, LogValue> = {},
  error?: unknown,
) {
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...fields,
    ...(error === undefined ? {} : { error: safeError(error) }),
  });
  if (level === "error") console.error(payload);
  else if (level === "warn") console.warn(payload);
  else console.info(payload);
}
