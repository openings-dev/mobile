import type { FoundationMessages } from "@/i18n/types";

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

export function formatShortDate(value: string | null, locale: string): string | null {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(value),
  );
}

export function countLabel(
  count: number,
  locale: string,
  copy: FoundationMessages["discovery"],
  entity: "job" | "author" | "community" = "job",
): string {
  const plural = { job: "jobs", author: "authors", community: "communities" } as const;
  return `${formatCount(count, locale)} ${copy[count === 1 ? entity : plural[entity]]}`;
}
