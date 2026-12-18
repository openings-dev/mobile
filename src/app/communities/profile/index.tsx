import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppHeader } from "@/components/app-header";
import { CatalogState } from "@/components/catalog-state";
import { DetailHeader } from "@/components/detail-header";
import { OpportunityCard } from "@/components/opportunity-card";
import { ProfileHero } from "@/components/profile-hero";
import { useCandidateState } from "@/contexts/candidate-state";
import { formatGeography } from "@/domain/openings/presentation";
import { useLocale } from "@/contexts/locale";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { countLabel, formatDate, formatLocation } from "@/domain/openings/formatting";
import { buildAuthorRoute, buildCommunityRoute, buildJobRoute } from "@/domain/openings/routing";
import { openHttpsUrl, shareUrl } from "@/services/external-actions";
import { trackProductEvent } from "@/services/telemetry/product-events";

interface CommunityProfileScreenProps {
  repository: string;
}

export function CommunityProfileScreen({ repository }: CommunityProfileScreenProps): React.ReactNode {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const catalog = useOpeningsCatalog();
  const candidate = useCandidateState();
  const failed = () => Alert.alert(messages.discovery.openError);
  const profile = catalog.communities.find(
    (item) => item.repository.toLocaleLowerCase() === repository.toLocaleLowerCase(),
  );
  const jobs = catalog.opportunities.filter((item) =>
    [item.repository, ...item.sources.map((source) => source.repository)].some(
      (repo) => repo.toLocaleLowerCase() === repository.toLocaleLowerCase(),
    ),
  );
  const status = catalog.status?.items.find((item) => item.repository === repository);
  useEffect(() => {
    if (!profile) return;
    trackProductEvent("Community Viewed", {
      activity: status?.state === "error" ? "error" : jobs.length > 0 ? "active" : "no-openings",
      repository: profile.repository,
    });
  }, [jobs.length, profile, status?.state]);
  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-canvas">
        <DetailHeader
          title={messages.communities.profileTitle}
          backLabel={messages.communities.title}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/communities"))}
        />
        <CatalogState
          pending={catalog.isLoading || catalog.isIncremental}
          message={
            catalog.isLoading || catalog.isIncremental ? messages.common.loading : messages.common.noResults
          }
        />
      </SafeAreaView>
    );
  }
  const canonical = `https://openings.dev${buildCommunityRoute(profile.repository)}`;
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["bottom", "left", "right"]}>
      <AppHeader />
      <ScrollView className="flex-1" contentContainerClassName="gap-6 pb-6">
        <DetailHeader
          title={messages.communities.profileTitle}
          backLabel={messages.communities.title}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/communities"))}
        />
        <ProfileHero
          activityLabel={messages.communities.latestActivity}
          activityValue={formatDate(profile.lastPostedAt, locale) ?? "—"}
          avatarUrl={profile.avatarUrl}
          countLabel={countLabel(jobs.length, locale, messages.discovery)}
          location={formatLocation(
            [profile.region, profile.country].map((term) => term && formatGeography(term, locale)),
          )}
          status={status?.state === "error" ? messages.communities.errors : undefined}
          subtitle={profile.repository}
          title={profile.name}
          onOpen={() => void openHttpsUrl(profile.repositoryUrl).catch(failed)}
          onShare={() => void shareUrl(profile.name, canonical).catch(failed)}
          openLabel={messages.communities.github}
        />
        <View className="gap-3">
          <Text
            accessibilityRole="header"
            className="mx-5 font-display text-product-title font-semibold text-foreground"
          >
            {messages.discovery.posts}
          </Text>
          {jobs.length === 0 ? (
            <CatalogState message={messages.common.noResults} />
          ) : (
            jobs.map((item) => (
              <OpportunityCard
                hideCommunityIdentity
                isSaved={candidate.isSaved(item.id)}
                item={item}
                key={item.id}
                onAuthorPress={() => router.push(buildAuthorRoute(item.author.handle) as never)}
                onPress={() => router.push(buildJobRoute(item.id) as never)}
                onToggleSaved={() => candidate.toggleSaved(item.id)}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
