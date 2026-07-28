type AlertError = {
  name?: string;
  code?: string;
};

export function normalizeCriticalAlertWebhookUrl(value: string | undefined) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function createCriticalAlertBody(input: {
  event: string;
  timestamp: string;
  environment: string;
  error?: AlertError;
}) {
  const errorSuffix = input.error?.code
    ? ` (${input.error.name || "Error"} / ${input.error.code})`
    : input.error?.name
      ? ` (${input.error.name})`
      : "";
  const message = `🚨 Kampüsüm kritik sunucu hatası: ${input.event}${errorSuffix} · ${input.environment} · ${input.timestamp}`;

  return {
    // Discord uses `content`; Slack-compatible incoming webhooks use `text`.
    // Keeping both makes this optional integration provider-independent.
    content: message,
    text: message,
    event: input.event,
    timestamp: input.timestamp,
    environment: input.environment,
    ...(input.error ? { error: input.error } : {}),
  };
}
