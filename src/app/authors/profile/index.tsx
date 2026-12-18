import { useRouter } from "expo-router";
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
import { deriveAuthors } from "@/domain/openings/discovery";
import { countLabel, formatDate, formatLocation } from "@/domain/openings/formatting";
import { buildAuthorRoute, buildCommunityRoute, buildJobRoute } from "@/domain/openings/routing";
import { openHttpsUrl, shareUrl } from "@/services/external-actions";

interface AuthorProfileScreenProps {
  handle: string;
}

export function AuthorProfileScreen({ handle }: AuthorProfileScreenProps): React.ReactNode {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const catalog = useOpeningsCatalog();
  const candidate = useCandidateState();
  const failed = () => Alert.alert(messages.discovery.openError);
  const normalized = handle.toLocaleLowerCase();
  const profile = deriveAuthors(catalog.opportunities).find((item) => item.handle === normalized);
  const jobs = catalog.opportunities.filter((item) => item.author.handle.toLocaleLowerCase() === normalized);
  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-canvas">
        <DetailHeader
          title={messages.authors.profileTitle}
          backLabel={messages.authors.title}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/authors"))}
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
  const githubUrl = `https://github.com/${encodeURIComponent(profile.handle)}`;
  const canonical = `https://openings.dev${buildAuthorRoute(profile.handle)}`;
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["bottom", "left", "right"]}>
      <AppHeader />
      <ScrollView className="flex-1" contentContainerClassName="gap-6 pb-6">
        <DetailHeader
          title={messages.authors.profileTitle}
          backLabel={messages.authors.title}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/authors"))}
        />
        <ProfileHero
          activityLabel={messages.authors.latestActivity}
          activityValue={formatDate(profile.lastPostedAt, locale) ?? "—"}
          avatarUrl={profile.avatarUrl}
          countLabel={countLabel(jobs.length, locale, messages.discovery)}
          location={formatLocation(
            [profile.region, profile.country].map((term) => term && formatGeography(term, locale)),
          )}
          subtitle={`@${profile.handle}`}
          title={profile.name}
          onOpen={() => void openHttpsUrl(githubUrl).catch(failed)}
          onShare={() => void shareUrl(profile.name, canonical).catch(failed)}
          openLabel={messages.authors.github}
        />
        <View className="gap-3">
          <Text
            accessibilityRole="header"
            className="mx-5 font-display text-product-title font-semibold text-foreground"
          >
            {messages.discovery.posts}
          </Text>
          {jobs.map((item) => (
            <OpportunityCard
              hideAuthorIdentity
              isSaved={candidate.isSaved(item.id)}
              item={item}
              key={item.id}
              onCommunityPress={() => router.push(buildCommunityRoute(item.repository) as never)}
              onPress={() => router.push(buildJobRoute(item.id) as never)}
              onToggleSaved={() => candidate.toggleSaved(item.id)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
