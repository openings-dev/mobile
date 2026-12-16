import type { Opportunity, OpportunityCommunity, OpportunitySource } from "./types";

// Old schema-6 pages can contain the issue body, pay and arbitrary source fields.
// Project only the structured facts the app uses before they enter the query cache.
const UNSAFE_FACT = /[<>@\r\n\p{Sc}]|https?:|www\.|\b(?:tel:|wa\.me|whatsapp|telegram|salary|sal[áa]rio|salaire|gehalt|stipendio|remunera[çc][aã]o|brl|usd|eur|gbp)\b|(?:\d[\s().+/-]*){7}|\b\d+(?:[.,]\d+)?\s*(?:k|mil|tr|triệu|vnd|usd|eur|brl|gbp)\b/iu;
const REPOSITORY = /^[a-z0-9-]+\/[a-z0-9_.-]+$/i;
const PUBLIC_ID = /^[a-z0-9_-]{1,100}$/i;

export function safeFact(value?: string): string | undefined {
  if (!value || value.length > 180 || UNSAFE_FACT.test(value.normalize("NFKC"))) return;
  return value.trim() || undefined;
}

function safeTags(values: string[]): string[] {
  return values.filter((value) => safeFact(value) !== undefined);
}

function publicCommunity(community: OpportunityCommunity, repository: string): OpportunityCommunity {
  return {
    avatarUrl: publicAvatar(community.avatarUrl),
    id: safeFact(community.id) ?? repository,
    name: safeFact(community.name) ?? repository,
    repository,
    url: `https://github.com/${repository}`,
  };
}

function publicAvatar(url: string | null): string | null {
  return url && /^https:\/\/(?:avatars\.githubusercontent\.com\/u\/\d+|github\.com\/[a-z0-9-]+\.png)(?:\?(?:v|size)=\d+)?$/i.test(url)
    ? url : null;
}

function publicSource(source: OpportunitySource): OpportunitySource | null {
  const { id, repository, url, createdAt, updatedAt } = source;
  if (!REPOSITORY.test(repository) || !PUBLIC_ID.test(id)) return null;
  const repositoryUrl = `https://github.com/${repository}`;
  const issue = url.match(/^https:\/\/github\.com\/([a-z0-9-]+\/[a-z0-9_.-]+)\/issues\/(\d+)$/i);
  if (!issue || issue[1]?.toLowerCase() !== repository.toLowerCase()) return null;

  return {
    id, repository, repositoryUrl, url, createdAt, updatedAt,
    sourceId: `${repository}#${issue[2]}`,
    community: publicCommunity(source.community, repository),
  };
}

export function indexedOpportunity(
  item: Opportunity & {
    sourceType?: unknown;
    factualVersion?: unknown;
    publicationHold?: unknown;
  },
): Opportunity | null {
  if (item.factualVersion !== 1 || item.sourceType !== "github-issue" || item.publicationHold) {
    return null;
  }
  const source = publicSource(item);
  const title = safeFact(item.title);
  const { author, taxonomy, jobLocation, freshness, dataProvenance } = item;
  if (!source || !title || item.issueState !== "open" ||
    !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(author.handle) || /\d{7}/.test(author.handle)) {
    return null;
  }
  const sources = (item.sources ?? []).map(publicSource).filter((entry) => entry !== null);

  return {
    ...source,
    title,
    issueState: "open",
    author: {
      handle: author.handle,
      id: author.handle,
      name: safeFact(author.name) ?? author.handle,
      avatarUrl: publicAvatar(author.avatarUrl),
    },
    companyName: safeFact(item.companyName),
    country: safeFact(item.country),
    region: safeFact(item.region),
    sources,
    deduplication: { sourceCount: Math.max(1, sources.length) },
    tags: safeTags(item.tags),
    taxonomy: taxonomy && {
      areas: safeTags(taxonomy.areas),
      employmentTypes: safeTags(taxonomy.employmentTypes),
      languages: safeTags(taxonomy.languages),
      seniority: safeTags(taxonomy.seniority),
      technologies: safeTags(taxonomy.technologies),
      workModels: safeTags(taxonomy.workModels),
    },
    jobLocation: jobLocation && {
      city: safeFact(jobLocation.city),
      confidence: jobLocation.confidence,
      country: safeFact(jobLocation.country),
      countryCode: safeFact(jobLocation.countryCode),
      displayText: safeFact(jobLocation.displayText),
      region: safeFact(jobLocation.region),
      remoteScope: safeFact(jobLocation.remoteScope),
      subdivision: safeFact(jobLocation.subdivision),
      workModel: safeFact(jobLocation.workModel),
    },
    freshness: freshness && {
      ageDays: freshness.ageDays,
      publishedAt: freshness.publishedAt,
      status: freshness.status,
    },
    dataProvenance: dataProvenance && {
      location: dataProvenance.location,
      seniority: dataProvenance.seniority,
      workModel: dataProvenance.workModel,
    },
  };
}
