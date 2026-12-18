import { createDefaultJobFilters } from "@/domain/openings/discovery";
import { buildWebDiscoveryUrl } from "@/app/jobs/helpers/share-search";

describe("buildWebDiscoveryUrl", () => {
  it("uses the public web query contract in deterministic order", () => {
    const filters = {
      ...createDefaultJobFilters(),
      country: "Brazil",
      freshnessDays: 30,
      query: "frontend",
      salaryOnly: true,
      sort: "updated" as const,
      technologies: ["react"],
      workModels: ["remote"],
    };

    expect(buildWebDiscoveryUrl(filters)).toBe(
      "https://openings.dev/opportunities/?country=Brazil&workModels=remote&technologies=react&freshness=30&search=frontend&sort=updated",
    );
  });

  it("uses the supported website locale in the canonical link", () => {
    expect(buildWebDiscoveryUrl(createDefaultJobFilters(), "pt-BR")).toBe(
      "https://openings.dev/pt/opportunities/",
    );
  });

  it.each(["job@example.org", "USD 20k", "WhatsApp +55 11 99999-0000"])(
    "omits contact details and pay terms from shared searches",
    (query) => {
      expect(buildWebDiscoveryUrl({ ...createDefaultJobFilters(), query, country: "Brazil" })).toBe(
        "https://openings.dev/opportunities/?country=Brazil",
      );
    },
  );

  it("never shares device-local candidate filters", () => {
    const url = buildWebDiscoveryUrl({
      ...createDefaultJobFilters(),
      newOnly: true,
      savedOnly: true,
    });

    expect(url).toBe("https://openings.dev/opportunities/");
    expect(url).not.toContain("new");
    expect(url).not.toContain("saved");
  });
});
