import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CatalogState } from "@/components/catalog-state";
import { DirectoryCard } from "@/components/directory-card";
import { ScreenHeader } from "@/components/screen-header";
import { DirectoryHeader } from "@/components/directory-header";
import { formatGeography } from "@/domain/openings/presentation";
import { useLocale } from "@/contexts/locale";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { useAppTheme } from "@/contexts/theme";
import { deriveAuthors, filterAndSortDirectory } from "@/domain/openings/discovery";
import { countLabel, formatShortDate, formatLocation } from "@/domain/openings/formatting";
import { buildAuthorRoute } from "@/domain/openings/routing";
import type { DirectoryFilters } from "@/domain/openings/types";
import { isOfflineCatalogError } from "@/services/openings-catalog";

export function AuthorsScreen(): React.ReactNode {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { theme } = useAppTheme();
  const catalog = useOpeningsCatalog();
  const [filters, setFilters] = useState<DirectoryFilters>({
    country: "all",
    query: "",
    region: "all",
    sort: "count",
  });
  const authors = useMemo(() => deriveAuthors(catalog.opportunities), [catalog.opportunities]);
  const visible = filterAndSortDirectory(
    authors,
    filters,
    (item) => [item.name, item.handle, `@${item.handle}`],
    (item) => item.handle,
  );
  const regions = [
    ...new Set(authors.map((item) => item.region).filter((value): value is string => Boolean(value))),
  ].sort();
  const countries = [
    ...new Set(authors.map((item) => item.country).filter((value): value is string => Boolean(value))),
  ].sort();
  const errorMessage = isOfflineCatalogError(catalog.error)
    ? messages.common.offline
    : messages.common.sourceError;
  if (catalog.isLoading && authors.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]}>
        <ScreenHeader title={messages.authors.title} description={messages.authors.description} />
        <CatalogState pending message={messages.common.loading} />
      </SafeAreaView>
    );
  }

  if (catalog.error && authors.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]}>
        <ScreenHeader title={messages.authors.title} description={messages.authors.description} />
        <CatalogState
          actionLabel={messages.common.retry}
          message={errorMessage}
          onAction={() => void catalog.refresh()}
        />
      </SafeAreaView>
    );
  }

  const header = (
    <DirectoryHeader
      entity="author"
      count={visible.length}
      countries={countries}
      regions={regions}
      filters={filters}
      onChange={setFilters}
    />
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]}>
      <FlatList
        data={visible}
        initialNumToRender={8}
        keyExtractor={(item) => item.handle}
        ListEmptyComponent={<CatalogState message={messages.common.noResults} />}
        ListFooterComponent={<View className="h-5" />}
        ListHeaderComponent={header}
        maxToRenderPerBatch={8}
        refreshControl={
          <RefreshControl
            refreshing={catalog.isRefreshing}
            onRefresh={() => void catalog.refresh()}
            tintColor={theme.colors["primary-deep"]}
          />
        }
        renderItem={({ item }) => (
          <DirectoryCard
            actionLabel={messages.authors.open}
            avatarUrl={item.avatarUrl}
            countLabel={countLabel(item.opportunitiesCount, locale, messages.discovery)}
            latestActivity={formatShortDate(item.lastPostedAt, locale)}
            location={formatLocation(
              [item.region, item.country].map((term) => term && formatGeography(term, locale)),
            )}
            onPress={() => router.push(buildAuthorRoute(item.handle) as never)}
            subtitle={`@${item.handle}`}
            title={item.name}
          />
        )}
        windowSize={7}
      />
    </SafeAreaView>
  );
}
