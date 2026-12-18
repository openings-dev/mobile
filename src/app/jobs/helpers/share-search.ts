import type { SupportedLocale } from "@openingshq/core";
import { safeFact } from "@/domain/openings/indexed-opportunity";
import type { JobFilters } from "@/domain/openings/types";

export function websiteRoot(locale: SupportedLocale): string {
  return "https://openings.dev" + (locale === "en" ? "" : "/" + locale.split("-")[0]);
}

function setList(params: URLSearchParams, key: string, values: string[]): void {
  if (values.length > 0) params.set(key, values.join(","));
}

export function buildWebDiscoveryUrl(filters: JobFilters, locale: SupportedLocale = "en"): string {
  const params = new URLSearchParams();

  if (filters.repository !== "all") params.set("repository", filters.repository);
  if (filters.region !== "all") params.set("region", filters.region);
  if (filters.country !== "all") params.set("country", filters.country);
  setList(params, "authors", filters.authors);
  setList(params, "workModels", filters.workModels);
  setList(params, "areas", filters.areas);
  setList(params, "technologies", filters.technologies);
  if (filters.technologyMatch === "all" && filters.technologies.length > 0) {
    params.set("technologyMatch", "all");
  }
  setList(params, "seniority", filters.seniority);
  setList(params, "employmentTypes", filters.employmentTypes);
  setList(params, "languages", filters.languages);
  if (filters.freshnessDays !== null) {
    params.set("freshness", String(filters.freshnessDays));
  }
  const search = safeFact(filters.query);
  if (search) params.set("search", search);
  if (filters.sort === "oldest" || filters.sort === "updated") params.set("sort", filters.sort);

  const query = params.toString();
  return `${websiteRoot(locale)}/opportunities/${query ? "?" + query : ""}`;
}
