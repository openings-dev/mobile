import { formatOpportunityTag } from "@/domain/openings/presentation";
import type { Opportunity } from "@/domain/openings/types";

export function values(
  items: Opportunity[],
  select: (item: Opportunity) => (string | undefined)[],
): string[] {
  return [...new Set(items.flatMap(select).filter((value): value is string => Boolean(value)))].sort();
}

export function technologyOptions(items: Opportunity[], locale: string, selected: string[] = []) {
  const counts = new Map(selected.map((value) => [value, 0]));
  for (const item of items) {
    for (const value of new Set(item.taxonomy?.technologies)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([value, count]) => ({
    value,
    count,
    label: formatOpportunityTag(value, locale),
  })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, locale));
}

export function workModels(item: Opportunity): string[] {
  if (item.taxonomy?.workModels.length) return item.taxonomy.workModels;
  return item.jobLocation?.workModel ? [item.jobLocation.workModel] : [];
}
