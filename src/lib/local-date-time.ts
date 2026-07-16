export type LocalDateTimeParts = {
  date: string;
  time: string;
};

export function localDateTimeParts(value?: string | null): LocalDateTimeParts {
  if (!value) return { date: "", time: "" };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "" };
  const offset = parsed.getTimezoneOffset() * 60_000;
  const localValue = new Date(parsed.getTime() - offset).toISOString();
  return { date: localValue.slice(0, 10), time: localValue.slice(11, 16) };
}

export function localDateTimeToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const parsed = new Date(`${date}T${time}:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
