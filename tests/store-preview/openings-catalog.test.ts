import jobs from "./jobs.json";
import { isOfflineCatalogError, loadOpeningsCatalog } from "./openings-catalog";

let mockLanguageTag = "en-US";

jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageTag: mockLanguageTag }],
}));

describe("isolated store screenshot catalog", () => {
  it.each([
    ["en-US", "en", "Sample jobs"],
    ["pt-PT", "pt-BR", "Vagas de exemplo"],
    ["es-ES", "es", "Ofertas de ejemplo"],
    ["fr-FR", "fr", "Offres fictives"],
    ["de-DE", "de", "Beispielstellen"],
    ["it-IT", "it", "Offerte di esempio"],
    ["ja-JP", "en", "Sample jobs"],
  ] as const)("renders only synthetic jobs for %s", async (tag, locale, label) => {
    mockLanguageTag = tag;
    const fetcher = jest.fn();
    const onMetadata = jest.fn();
    const onProgress = jest.fn();
    const { opportunities, ...metadata } = await loadOpeningsCatalog({ fetcher, onMetadata, onProgress });

    expect(fetcher).not.toHaveBeenCalled();
    expect(onMetadata).toHaveBeenCalledWith(metadata);
    expect(onProgress).toHaveBeenCalledWith({ items: opportunities, loadedPages: 1, totalPages: 1 });
    expect(opportunities.map((job) => job.title)).toEqual(jobs[locale].map((job) => job.title));
    expect(new Set(opportunities.map((job) => job.id)).size).toBe(jobs.en.length);
    expect(metadata.manifest.totals.openOpportunities).toBe(opportunities.length);
    expect(JSON.stringify(opportunities)).not.toMatch(/https?:|@|\p{Sc}|salary|description|contact/iu);
    for (const job of opportunities) {
      expect(job.id).toMatch(/^preview-/);
      expect(job.community.name).toBe(label);
      expect(job.author.avatarUrl).toBeNull();
      expect(job.community.avatarUrl).toBeNull();
      expect(job.companyName).toBeTruthy();
      expect(job.url).toBe("");
      expect(job.repositoryUrl).toBe("");
      expect(job.sources).toHaveLength(0);
      expect(job.freshness?.status).toBe("fresh");
    }
  });

  it("honors cancellation before showing any fixture data", async () => {
    const controller = new AbortController();
    controller.abort();
    const onMetadata = jest.fn();
    await expect(loadOpeningsCatalog({ signal: controller.signal, onMetadata })).rejects.toThrow(/cancelled/);
    expect(onMetadata).not.toHaveBeenCalled();
    expect(isOfflineCatalogError(new TypeError("Network request failed"))).toBe(false);
  });
});
