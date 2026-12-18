import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CatalogState } from "@/components/catalog-state";
import { DataConfidenceCard } from "@/components/data-confidence-card";
import { DetailHeader } from "@/components/detail-header";
import { EntityAvatar } from "@/components/entity-avatar";
import { JobDetailActions } from "@/components/job-detail-actions";
import { JobReport } from "@/components/job-report";
import { JobFacts, OpportunityCard } from "@/components/opportunity-card";
import { useBlockedAuthors } from "@/contexts/blocked-authors";
import { useCandidateState } from "@/contexts/candidate-state";
import { useLocale } from "@/contexts/locale";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { useAppTheme } from "@/contexts/theme";
import { formatDate } from "@/domain/openings/formatting";
import { buildOpportunityConfidence } from "@/domain/opportunity-confidence";
import { findSimilarJobs } from "@/domain/openings/discovery";
import { buildOpportunityCardPresentation, formatOpportunityTag } from "@/domain/openings/presentation";
import { buildAuthorRoute, buildCommunityRoute, buildJobRoute } from "@/domain/openings/routing";
import { openHttpsUrl, shareUrl } from "@/services/external-actions";
import { trackProductEvent } from "@/services/telemetry/product-events";

interface JobDetailsScreenProps {
  id: string;
}

function ageBucket(createdAt: string): "0-7" | "8-30" | "31-90" | "91+" {
  const days = Math.max(0, (Date.now() - Date.parse(createdAt)) / 86_400_000);
  if (days <= 7) return "0-7";
  if (days <= 30) return "8-30";
  if (days <= 90) return "31-90";
  return "91+";
}

function savedCountBucket(count: number): "0" | "1-5" | "6-20" | "21+" {
  if (count === 0) return "0";
  if (count <= 5) return "1-5";
  if (count <= 20) return "6-20";
  return "21+";
}

export function JobDetailsScreen({ id }: JobDetailsScreenProps): React.ReactNode {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { theme } = useAppTheme();
  const catalog = useOpeningsCatalog();
  const candidate = useCandidateState();
  const { blockAuthor } = useBlockedAuthors();
  const [reportVisible, setReportVisible] = useState(false);
  const [sourcesVisible, setSourcesVisible] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const sourcePosition = useRef(0);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/jobs"));
  const failed = () => Alert.alert(messages.discovery.openError);
  const item = catalog.opportunities.find((opportunity) => opportunity.id === id);
  const markViewed = candidate.markViewed;

  useEffect(() => {
    if (item) {
      markViewed(item.id);
      trackProductEvent("Job Viewed", {
        age: ageBucket(item.createdAt),
        jobId: item.id,
        sourceCount: item.sources.length,
      });
    }
  }, [item, markViewed]);

  if (!item) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={["top", "left", "right"]}>
        <DetailHeader backLabel={messages.common.close} onBack={back} title={messages.jobs.detailsTitle} />
        <CatalogState
          pending={catalog.isLoading || catalog.isIncremental}
          message={
            catalog.isLoading || catalog.isIncremental ? messages.common.loading : messages.common.noResults
          }
        />
      </SafeAreaView>
    );
  }

  const similar = findSimilarJobs(item, catalog.opportunities, 3);
  const presentation = buildOpportunityCardPresentation(item, 12);
  const confidence = buildOpportunityConfidence(item, catalog.status);
  const communityName = item.community.name || item.repository;
  const canonicalUrl = `https://openings.dev${buildJobRoute(item.id)}`;

  const date = formatDate(item.createdAt, locale);
  const tags = presentation.supportingTags.filter(({ category }) => category !== "seniority");
  return (
    <SafeAreaView className="flex-1 bg-paper" edges={["top", "left", "right"]}>
      <JobDetailActions
        isSaved={candidate.isSaved(item.id)}
        labels={{
          actions: messages.jobs.actions,
          back: messages.discovery.back,
          sources: messages.discovery.sources,
          blockAuthor: messages.safety.blockAuthor,
          closeActions: messages.jobs.closeActions,
          openOriginal: messages.jobs.openOriginal,
          report: messages.jobs.reportProblem,
          save: candidate.isSaved(item.id) ? messages.jobs.unsave : messages.jobs.save,
          share: messages.jobs.share,
        }}
        title={item.title}
        onBack={back}
        onSources={() => {
          setSourcesVisible(true);
          scroll.current?.scrollTo({ y: sourcePosition.current, animated: false });
        }}
        onOpenOriginal={() => {
          trackProductEvent("Original Listing Opened", { jobId: item.id, sourceCount: item.sources.length });
          void openHttpsUrl(item.url).catch(failed);
        }}
        onBlockAuthor={() =>
          Alert.alert(
            messages.safety.blockAuthor,
            messages.safety.blockConfirm.replace("{handle}", item.author.handle),
            [
              { text: messages.common.close, style: "cancel" },
              {
                text: messages.safety.blockAuthor,
                style: "destructive",
                onPress: () => {
                  void blockAuthor(item.author.handle)
                    .then(back)
                    .catch(() => Alert.alert(messages.safety.storageError));
                },
              },
            ],
          )
        }
        onReport={() => setReportVisible(true)}
        onShare={() => void shareUrl(item.title, canonicalUrl).catch(failed)}
        onToggleSaved={() => {
          const nextCount = candidate.isSaved(item.id)
            ? Math.max(0, candidate.savedIds.size - 1)
            : candidate.savedIds.size + 1;
          candidate.toggleSaved(item.id);
          trackProductEvent("Job Saved", { jobId: item.id, savedCount: savedCountBucket(nextCount) });
        }}
      >
        <ScrollView ref={scroll} className="flex-1" contentContainerClassName="gap-6 py-6">
          <View className="mx-5 gap-5">
            <Pressable
              accessibilityLabel={messages.jobs.showCommunityJobs.replace("{name}", communityName)}
              accessibilityRole="button"
              className="min-h-11 flex-row items-center gap-3 active:opacity-60"
              onPress={() => router.push(buildCommunityRoute(item.repository) as never)}
            >
              <EntityAvatar name={communityName} uri={item.community.avatarUrl} />
              <Text className="flex-1 font-body text-product-body font-semibold text-muted-foreground">
                {communityName}
              </Text>
            </Pressable>
            <Text
              accessibilityRole="header"
              className="font-display text-[31px] font-semibold leading-[36px] tracking-[-1px] text-foreground"
            >
              {item.title}
            </Text>
            {item.companyName && (
              <Text className="font-body text-product-body font-semibold text-muted-foreground">
                {item.companyName}
              </Text>
            )}
            <JobFacts item={item} />
            {tags.length > 0 && (
              <View className="flex-row flex-wrap gap-2">
                {tags.map(({ value, category }, index) => (
                  <View key={category + value} className="max-w-full flex-row items-center gap-2">
                    <Text className="shrink font-body text-base font-medium text-foreground">
                      {formatOpportunityTag(value, locale)}
                    </Text>
                    {index < tags.length - 1 && (
                      <Text className="font-body text-base text-muted-foreground">·</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
          <View
            onLayout={({ nativeEvent }) => {
              sourcePosition.current = nativeEvent.layout.y;
            }}
          >
            {sourcesVisible ? (
              <>
                <DataConfidenceCard
                  copy={messages.jobs.dataConfidence}
                  item={item}
                  locale={locale}
                  onOpenSource={(url) => void openHttpsUrl(url).catch(failed)}
                  summary={confidence}
                />
                <Pressable
                  accessibilityRole="button"
                  className="mx-5 mt-3 min-h-11 items-center justify-center rounded-control border border-control"
                  onPress={() => setSourcesVisible(false)}
                >
                  <Text className="font-body text-product-body font-semibold text-primary-deep">
                    {messages.discovery.hideSources}
                  </Text>
                </Pressable>
              </>
            ) : (
              <View className="mx-5 gap-3 border-t border-line pt-6">
                <Text
                  accessibilityRole="header"
                  className="mb-1 font-display text-card-title font-semibold text-foreground"
                >
                  {messages.discovery.about}
                </Text>
                <Text selectable className="font-mono text-sm text-primary-deep">
                  {item.repository}
                </Text>
                {date && (
                  <Text className="font-body text-product-body text-muted-foreground">
                    {messages.jobs.posted} {date}
                  </Text>
                )}
                <Text className="mt-2 font-body text-product-body text-muted-foreground">
                  {messages.jobs.dataConfidence.originalAuthority}
                </Text>
                {confidence.stale && (
                  <Text className="font-body text-product-body text-warning-foreground">
                    {messages.jobs.dataConfidence.staleWarning}
                  </Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  className="min-h-11 flex-row items-center gap-2"
                  onPress={() => setSourcesVisible(true)}
                >
                  <Text className="shrink font-body text-product-body font-semibold text-primary-deep">
                    {messages.discovery.sources}
                  </Text>
                  <ChevronRight color={theme.colors["primary-deep"]} size={17} />
                </Pressable>
              </View>
            )}
          </View>
          <Pressable
            accessibilityLabel={messages.jobs.showAuthorJobs.replace("{handle}", item.author.handle)}
            accessibilityRole="button"
            className="mx-5 min-h-11 flex-row items-center gap-3 border-t border-line pt-3 active:opacity-60"
            onPress={() => router.push(buildAuthorRoute(item.author.handle) as never)}
          >
            <EntityAvatar
              name={item.author.name || item.author.handle}
              size="small"
              uri={item.author.avatarUrl}
            />
            <Text className="flex-1 font-body text-product-body font-semibold text-primary-deep">
              @{item.author.handle}
            </Text>
            <ChevronRight color={theme.colors["primary-deep"]} size={17} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            className="mx-5 min-h-11 justify-center rounded-control border border-line px-16 py-3"
            onPress={() => setReportVisible(true)}
          >
            <Text className="font-body text-label font-medium text-primary-deep">
              {messages.safety.reportTitle}
            </Text>
          </Pressable>

          {similar.length > 0 ? (
            <View className="gap-3 border-t border-line pt-6">
              <Text className="mx-5 font-display text-card-title font-semibold text-foreground">
                {messages.jobs.similar}
              </Text>
              {similar.map((opportunity) => (
                <OpportunityCard
                  isSaved={candidate.isSaved(opportunity.id)}
                  item={opportunity}
                  key={opportunity.id}
                  onAuthorPress={() => router.push(buildAuthorRoute(opportunity.author.handle) as never)}
                  onCommunityPress={() => router.push(buildCommunityRoute(opportunity.repository) as never)}
                  onPress={() => router.push(buildJobRoute(opportunity.id) as never)}
                  onToggleSaved={() => candidate.toggleSaved(opportunity.id)}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>
      </JobDetailActions>
      {reportVisible ? (
        <JobReport
          canonicalUrl={canonicalUrl}
          sourceUrl={item.url}
          jobId={item.id}
          onClose={() => setReportVisible(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}
