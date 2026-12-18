import {
  buildOpportunityCardPresentation,
  formatOpportunityTag,
  formatVisibleResultRange,
  locationLabel,
} from "@/domain/openings/presentation";
import { makeOpportunity } from "../fixtures/openings";

describe("opportunity presentation", () => {
  it("orders structured card metadata and reports overflow without duplicates", () => {
    const item = makeOpportunity("presentation", {
      tags: ["remote", "typescript", "React Native", "product"],
      taxonomy: {
        areas: ["mobile"],
        employmentTypes: ["full-time"],
        languages: ["english"],
        seniority: ["senior"],
        technologies: ["react-native", "typescript"],
        workModels: ["remote"],
      },
    });

    expect(buildOpportunityCardPresentation(item, 3)).toEqual({
      overflowCount: 4,
      sourceCount: 0,
      supportingTags: [
        { category: "seniority", value: "senior" },
        { category: "technology", value: "react-native" },
        { category: "technology", value: "typescript" },
      ],
      workModel: "remote",
    });
  });

  it("uses the strongest available source count", () => {
    const source = {
      community: makeOpportunity("source").community,
      createdAt: "2026-09-01T12:00:00Z",
      id: "source-1",
      repository: "openings-dev/jobs",
      repositoryUrl: "https://github.com/openings-dev/jobs",
      updatedAt: "2026-09-01T12:30:00Z",
      url: "https://github.com/openings-dev/jobs/issues/1",
    };
    const item = makeOpportunity("sources", {
      deduplication: { sourceCount: 3 },
      sources: [source, { ...source, id: "source-2" }],
    });

    expect(buildOpportunityCardPresentation(item).sourceCount).toBe(3);
  });

  it("formats canonical product tags for the active locale", () => {
    expect(formatOpportunityTag("remote", "pt-BR")).toBe("Remoto");
    expect(formatOpportunityTag("React Native", "en")).toBe("React Native");
    expect(formatOpportunityTag("especialista", "de")).toBe("Spezialist");
    expect(formatOpportunityTag("product-design", "en")).toBe("Product Design");
  });

  it("localizes the taxonomy and avoids duplicating work model as a location", () => {
    expect(formatOpportunityTag("data-ai", "pt-BR")).toBe("Dados e IA");
    expect(formatOpportunityTag("en", "pt-BR")).toBe("Inglês");
    expect(formatOpportunityTag("part-time", "fr")).toBe("Temps partiel");
    expect(formatOpportunityTag("devops-sre", "de")).toBe("DevOps / SRE");
    const role = makeOpportunity("localized", {
      jobLocation: { displayText: "Brazil · Remote", workModel: "remote" },
    });
    expect(locationLabel(role, "Mundo todo", "pt-BR")).toBe("Brasil");
    expect(
      locationLabel(
        makeOpportunity("remote", { jobLocation: { displayText: "Remote", workModel: "remote" } }),
        "Worldwide",
        "en",
      ),
    ).toBeUndefined();
  });

  it("describes the visible range without inventing a first result", () => {
    expect(formatVisibleResultRange(20, 795)).toEqual({ end: 20, start: 1 });
    expect(formatVisibleResultRange(900, 795)).toEqual({ end: 795, start: 1 });
    expect(formatVisibleResultRange(0, 0)).toEqual({ end: 0, start: 0 });
  });
});
