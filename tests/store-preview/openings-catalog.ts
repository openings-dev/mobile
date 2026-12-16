// Metro substitutes this module only for disposable screenshot builds.
import { getLocales } from "expo-localization";

import type { Opportunity } from "@/domain/openings/types";
import { resolveLocale } from "@/i18n/resolve-locale";
import type {
  CatalogMetadata,
  CatalogProgress,
  OpeningsCatalog,
  isOfflineCatalogError as offlineError,
  loadOpeningsCatalog as loadCatalog,
} from "@/services/openings-catalog";

import jobs from "./jobs.json";

export type { CatalogMetadata, CatalogProgress, OpeningsCatalog };

const LABELS = {
  en: { name: "Sample jobs", location: "Worldwide" },
  "pt-BR": { name: "Vagas de exemplo", location: "Mundo todo" },
  es: { name: "Ofertas de ejemplo", location: "Todo el mundo" },
  it: { name: "Offerte di esempio", location: "Tutto il mondo" },
  fr: { name: "Offres fictives", location: "Monde entier" },
  de: { name: "Beispielstellen", location: "Weltweit" },
};

const STACKS = new Map([
  ["mobile", { area: "mobile", level: "senior", tools: ["react-native", "typescript"] }],
  ["backend", { area: "backend", level: "pleno", tools: ["go", "postgres", "redis"] }],
  ["data", { area: "data-engineering", level: "senior", tools: ["python", "aws"] }],
  ["frontend", { area: "frontend", level: "junior", tools: ["vue", "typescript"] }],
]);

const DAY_MS = 86_400_000;
const REPOSITORY = "demo.invalid/jobs";

export const isOfflineCatalogError: typeof offlineError = () => false;

export const loadOpeningsCatalog: typeof loadCatalog = async ({
  signal, onMetadata, onProgress,
} = {}) => {
  if (signal?.aborted) throw new Error("Catalog load cancelled");
  const locale = resolveLocale(getLocales().map(({ languageTag }) => languageTag));
  const { name, location } = LABELS[locale];
  const now = Date.now();
  const generatedAt = new Date(now).toISOString();
  const community = {
    avatarUrl: null, name, repository: REPOSITORY, repositoryUrl: "",
    country: "", countryCode: "", region: "", lastPostedAt: generatedAt,
  };
  const opportunities = jobs[locale].map(({ title, companyName, role }, index): Opportunity => {
    const stack = STACKS.get(role);
    if (!stack) throw new Error("Unknown screenshot fixture");
    const createdAt = new Date(now - index * DAY_MS).toISOString();
    const handle = `demo_${role}`;
    return {
      id: `preview-${role}`,
      title, companyName, createdAt, updatedAt: createdAt,
      author: { id: handle, handle, name: companyName, avatarUrl: null },
      community: { name, id: REPOSITORY, repository: REPOSITORY, avatarUrl: null, url: "" },
      repository: REPOSITORY, repositoryUrl: "", url: "", sources: [],
      issueState: "open",
      tags: [...stack.tools],
      jobLocation: { displayText: location, workModel: "remote" },
      taxonomy: {
        areas: [stack.area], employmentTypes: [], languages: [],
        seniority: [stack.level], technologies: [...stack.tools], workModels: ["remote"],
      },
      freshness: { ageDays: index, publishedAt: createdAt, status: "fresh" },
      dataProvenance: { location: "declared", seniority: "declared", workModel: "declared" },
    };
  });
  const count = opportunities.length;
  const metadata: CatalogMetadata = {
    manifest: {
      schemaVersion: 6, generatedAt, dataHash: "preview", pageSize: count,
      files: { communities: "", status: "" },
      pages: [{ page: 1, file: "", count }],
      totals: { communities: 1, openOpportunities: count, pages: 1 },
    },
    communities: {
      generatedAt,
      items: [{ ...community, scope: "global", locale, opportunitiesCount: count }],
    },
    status: {
      generatedAt,
      items: [{ ...community, state: "healthy", openOpportunities: count, lastSuccessfulSyncAt: generatedAt }],
      totals: { communities: 1, errors: 0, healthy: 1, noOpenings: 0 },
    },
  };
  onMetadata?.(metadata);
  onProgress?.({ items: opportunities, loadedPages: 1, totalPages: 1 });
  return { ...metadata, opportunities };
};
