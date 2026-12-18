import { useRouter } from "expo-router";
import { SearchX } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ActionButton } from "@/components/action-button";
import { CatalogState } from "@/components/catalog-state";
import { NewMatchesCard } from "@/components/new-matches-card";
import { OpportunityCard } from "@/components/opportunity-card";
import { useCandidateState } from "@/contexts/candidate-state";
import { useDiscovery } from "@/contexts/discovery";
import { useLocale } from "@/contexts/locale";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { useAppTheme } from "@/contexts/theme";
import { createDefaultJobFilters, filterAndSortJobs } from "@/domain/openings/discovery";
import { buildAuthorRoute, buildCommunityRoute, buildJobRoute } from "@/domain/openings/routing";
import { formatGeography, formatOpportunityTag } from "@/domain/openings/presentation";
import type { JobFilters, JobSort } from "@/domain/openings/types";
import type { TelemetryFilterDimension } from "@/services/telemetry/contracts";
import { isOfflineCatalogError } from "@/services/openings-catalog";
import { trackProductEvent } from "@/services/telemetry/product-events";
import { JobsFilterModal } from "./components/jobs-filter-modal";
import { JobsResultToolbar } from "./components/jobs-result-toolbar";
import { JobsWorkspaceHeader } from "./components/jobs-workspace-header";
import {
  activeLabel,
  countModalFilters,
  getActiveJobFilters,
  removeActiveJobFilter,
} from "./helpers/filter-presentation";

const PAGE_SIZE = 20;

function lengthBucket(length: number): "1-3" | "4-10" | "11-30" | "31+" {
  if (length <= 3) return "1-3";
  if (length <= 10) return "4-10";
  if (length <= 30) return "11-30";
  return "31+";
}

function resultBucket(count: number): "0" | "1-10" | "11-50" | "51+" {
  if (count === 0) return "0";
  if (count <= 10) return "1-10";
  if (count <= 50) return "11-50";
  return "51+";
}

function changedFilter(
  previous: JobFilters,
  next: JobFilters,
): { dimension: TelemetryFilterDimension; value: string } | null {
  const scalar: readonly [keyof JobFilters, TelemetryFilterDimension][] = [
    ["country", "country"],
    ["region", "region"],
    ["repository", "community"],
    ["freshnessDays", "freshness"],
  ];
  for (const [key, dimension] of scalar) {
    if (previous[key] !== next[key]) return { dimension, value: String(next[key] ?? "all") };
  }
  const lists: readonly [keyof JobFilters, TelemetryFilterDimension][] = [
    ["areas", "area"],
    ["workModels", "work-model"],
    ["seniority", "seniority"],
    ["technologies", "technology"],
    ["employmentTypes", "employment-type"],
  ];
  for (const [key, dimension] of lists) {
    const before = previous[key] as string[];
    const after = next[key] as string[];
    if (before.join("|") !== after.join("|")) {
      return { dimension, value: after.find((value) => !before.includes(value)) ?? "none" };
    }
  }
  return null;
}

export function JobsScreen({ collection }: { collection?: "saved" | "new" }): React.ReactNode {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { theme } = useAppTheme();
  const catalog = useOpeningsCatalog();
  const candidate = useCandidateState();
  const discovery = useDiscovery();
  const [collectionSort, setCollectionSort] = useState<JobSort>("newest");
  const filters = useMemo<JobFilters>(() => {
    if (!collection) return discovery.filters;
    return {
      ...createDefaultJobFilters(),
      ...(collection === "new" ? discovery.followed : {}),
      newOnly: collection === "new",
      savedOnly: collection === "saved",
      sort: collectionSort,
    };
  }, [collection, collectionSort, discovery.filters, discovery.followed]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const filtered = useMemo(
    () => filterAndSortJobs(catalog.opportunities, filters, candidate),
    [candidate, catalog.opportunities, filters],
  );
  const visible = filtered.slice(0, visibleCount);
  const newMatchCount = useMemo(
    () =>
      filterAndSortJobs(
        catalog.opportunities,
        { ...createDefaultJobFilters(), ...discovery.followed, newOnly: true },
        candidate,
      ).length,
    [candidate, catalog.opportunities, discovery.followed],
  );
  const dismissalPredatesVisit = Boolean(
    !candidate.newMatchesDismissedAt ||
      (candidate.previousVisitAt &&
        Date.parse(candidate.newMatchesDismissedAt) < Date.parse(candidate.previousVisitAt)),
  );
  const showNewMatches = !collection && discovery.followed && newMatchCount > 0 && dismissalPredatesVisit;
  const updateFilters = (next: JobFilters) => {
    const change = changedFilter(filters, next);
    if (change) trackProductEvent("Filter Applied", { ...change, locale });
    setVisibleCount(PAGE_SIZE);
    if (collection) setCollectionSort(next.sort);
    else discovery.setFilters(next);
  };
  const activeFilters = useMemo(() => getActiveJobFilters(filters), [filters]);
  const errorMessage = isOfflineCatalogError(catalog.error)
    ? messages.common.offline
    : messages.common.sourceError;
  const copy = messages.discovery;
  const backToJobs = () => router.dismissTo("/jobs");
  const header = (
    <View>
      {collection ? (
        <View className="gap-3 p-5">
          <View className="flex-row items-center gap-3">
            <Text
              accessibilityRole="header"
              className="flex-1 font-display text-[30px] font-semibold leading-[38px] tracking-[-1px] text-foreground"
            >
              {collection === "new" ? messages.jobs.newOnly : messages.jobs.workspace.savedJobs}
            </Text>
            <Pressable
              accessibilityRole="button"
              className="min-h-11 justify-center rounded-control border border-control px-16"
              onPress={backToJobs}
            >
              <Text className="font-body text-product-body font-semibold text-foreground">
                {copy.viewAll}
              </Text>
            </Pressable>
          </View>
          <Text className="font-body text-product-body text-muted-foreground">
            {collection === "saved" ? copy.local : copy.visit}
          </Text>
          {collection === "new" &&
            (discovery.followed ? (
              <View className="gap-2 rounded-card border border-line bg-primary-soft px-5 pb-2 pt-5">
                <Text className="font-body text-card-title font-semibold text-foreground">
                  {[...filters.technologies, ...filters.workModels]
                    .map((term) => formatOpportunityTag(term, locale))
                    .join(" · ") || messages.common.all}
                </Text>
                <Text className="font-body text-sm text-muted-foreground">
                  {filters.country === "all"
                    ? messages.jobs.workspace.allCountries
                    : formatGeography(filters.country, locale)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  className="min-h-11 justify-center"
                  onPress={() => router.push("/follow")}
                >
                  <Text className="font-body text-product-body font-semibold text-primary-deep">
                    {copy.edit}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ActionButton primary icon="bell" label={copy.follow} onPress={() => router.push("/follow")} />
            ))}
        </View>
      ) : (
        <JobsWorkspaceHeader
          activeFilters={activeFilters}
          filters={filters}
          filtersOpen={filterOpen}
          items={catalog.opportunities}
          messages={messages}
          modalFilterCount={countModalFilters(filters)}
          onChange={updateFilters}
          onClearFilters={() => updateFilters(createDefaultJobFilters())}
          onOpenFilters={() => setFilterOpen(true)}
          onRemoveFilter={(filter) => updateFilters(removeActiveJobFilter(filters, filter))}
          onSubmitSearch={() =>
            trackProductEvent("Search Submitted", {
              activeFilterCount: activeFilters.length,
              locale,
              queryLength: lengthBucket(filters.query.length),
              resultCount: resultBucket(filtered.length),
            })
          }
        />
      )}
      {showNewMatches ? (
        <NewMatchesCard
          copy={messages.jobs.newMatches}
          onDismiss={candidate.dismissNewMatches}
          onShow={() => router.push("/new")}
        />
      ) : null}
      <JobsResultToolbar
        filters={filters}
        generatedAt={catalog.generatedAt}
        isIncremental={catalog.isIncremental}
        loadedPages={catalog.loadedPages}
        locale={locale}
        messages={messages}
        onChange={updateFilters}
        resultCount={filtered.length}
        totalPages={catalog.totalPages}
        visibleCount={visible.length}
      />
    </View>
  );
  const restrictive =
    !collection && !filtered.length && !catalog.isLoading && !catalog.isIncremental
      ? activeFilters.find(
          (entry) =>
            entry.kind !== "sort" &&
            filterAndSortJobs(catalog.opportunities, removeActiveJobFilter(filters, entry), candidate)
              .length > 0,
        )
      : undefined;
  const clear = () => updateFilters(createDefaultJobFilters());
  const emptyState =
    catalog.isLoading || catalog.isIncremental || !candidate.hydrated || !discovery.hydrated ? (
      <CatalogState pending message={messages.common.loading} />
    ) : catalog.error && catalog.opportunities.length === 0 ? (
      <CatalogState
        message={errorMessage}
        actionLabel={messages.common.retry}
        onAction={() => void catalog.refresh()}
      />
    ) : (
      <View className="gap-5 p-5">
        <SearchX color={theme.colors["primary-deep"]} size={35} strokeWidth={1.8} />
        <Text
          accessibilityRole="header"
          className="font-display text-product-title font-semibold text-foreground"
        >
          {collection === "saved"
            ? copy.emptySaved
            : collection === "new"
              ? copy.emptyNew
              : messages.common.noResults}
        </Text>
        {collection ? (
          <ActionButton icon="back" primary label={copy.back} onPress={backToJobs} />
        ) : restrictive ? (
          <ActionButton
            icon="remove"
            primary
            label={messages.jobs.workspace.removeFilter.replace(
              "{filter}",
              activeLabel(restrictive, messages, locale),
            )}
            onPress={() => updateFilters(removeActiveJobFilter(filters, restrictive))}
          />
        ) : activeFilters.length ? (
          <ActionButton icon="remove" primary label={messages.jobs.workspace.clearFilters} onPress={clear} />
        ) : null}
      </View>
    );
  const footer =
    visibleCount < filtered.length ? (
      <Pressable
        accessibilityRole="button"
        className="mx-5 mb-5 min-h-11 items-center justify-center rounded-control border border-line bg-paper"
        onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
      >
        <Text className="font-body text-product-body font-semibold text-primary-deep">
          {messages.common.loadMore}
        </Text>
      </Pressable>
    ) : visible.length && !catalog.isIncremental && (activeFilters.length || collection) ? (
      <View className="gap-5 px-5 pb-6">
        <Text className="font-body text-product-body text-muted-foreground">{copy.end}</Text>
        <ActionButton icon="back" label={copy.back} onPress={collection ? backToJobs : clear} />
      </View>
    ) : (
      <View className="h-5" />
    );

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]} testID="jobs-screen">
      <FlatList
        keyboardShouldPersistTaps="handled"
        data={collection && (!candidate.hydrated || !discovery.hydrated) ? [] : visible}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={footer}
        maxToRenderPerBatch={8}
        refreshControl={
          <RefreshControl
            refreshing={catalog.isRefreshing}
            onRefresh={() => void catalog.refresh()}
            tintColor={theme.colors["primary-deep"]}
          />
        }
        renderItem={({ item }) => {
          const isNew = Boolean(
            candidate.previousVisitAt &&
              !candidate.viewedIds.has(item.id) &&
              Date.parse(item.createdAt) > Date.parse(candidate.previousVisitAt),
          );
          return (
            <OpportunityCard
              item={item}
              isSaved={candidate.isSaved(item.id)}
              isNew={isNew}
              onAuthorPress={() => router.push(buildAuthorRoute(item.author.handle) as never)}
              onCommunityPress={() => router.push(buildCommunityRoute(item.repository) as never)}
              onToggleSaved={() => candidate.toggleSaved(item.id)}
              onPress={() => router.push(buildJobRoute(item.id) as never)}
            />
          );
        }}
        windowSize={7}
      />
      {filterOpen && (
        <JobsFilterModal
          locale={locale}
          open={filterOpen}
          filters={filters}
          items={catalog.opportunities}
          messages={messages}
          onChange={updateFilters}
          onClose={() => setFilterOpen(false)}
          onShortcut={(shortcut) => trackProductEvent("Discovery Shortcut Opened", { locale, shortcut })}
          resultCount={filtered.length}
        />
      )}
    </SafeAreaView>
  );
}
