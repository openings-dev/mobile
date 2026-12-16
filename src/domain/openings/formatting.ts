export function formatDate(value: string | null, locale: string): string | null {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function formatCount(value: number, locale: string): string {
  return value.toLocaleString(locale);
}

export function formatLocation(parts: (string | undefined)[]): string {
  return parts.filter(Boolean).join(" · ");
}
