import { Bookmark, BookmarkCheck, MapPin } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { EntityAvatar } from "@/components/entity-avatar";
import { SavedNotice } from "@/components/saved-notice";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";
import { formatShortDate } from "@/domain/openings/formatting";
import {
  buildOpportunityCardPresentation,
  formatOpportunityTag,
  locationLabel,
} from "@/domain/openings/presentation";
import type { Opportunity } from "@/domain/openings/types";

interface OpportunityCardProps {
  hideAuthorIdentity?: boolean;
  hideCommunityIdentity?: boolean;
  isNew?: boolean;
  isSaved: boolean;
  item: Opportunity;
  onAuthorPress?: () => void;
  onCommunityPress?: () => void;
  onPress: () => void;
  onToggleSaved: () => void;
}

export function JobFacts({ item }: { item: Opportunity }): React.ReactNode {
  const { messages, locale } = useLocale();
  const { theme } = useAppTheme();
  const location = locationLabel(item, messages.discovery.worldwide, locale);
  const workModel = item.jobLocation?.workModel ?? item.taxonomy?.workModels[0];
  const seniority = item.taxonomy?.seniority[0];
  if (!location && !workModel && !seniority) return null;
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      {workModel && (
        <View className="min-h-7 max-w-full justify-center rounded-pill bg-primary-soft px-3">
          <Text className="font-body text-label font-semibold text-mint-foreground">
            {formatOpportunityTag(workModel, locale)}
          </Text>
        </View>
      )}
      {seniority && (
        <View className="min-h-7 max-w-full justify-center rounded-pill bg-surface-muted px-3">
          <Text className="font-body text-label font-semibold text-foreground">
            {formatOpportunityTag(seniority, locale)}
          </Text>
        </View>
      )}
      {location && (
        <View className="max-w-full flex-row items-center gap-1">
          <MapPin
            color={theme.colors["muted-foreground"]}
            size={15}
            strokeWidth={1.8}
            accessibilityElementsHidden
          />
          <Text className="shrink font-body text-label font-medium text-muted-foreground">{location}</Text>
        </View>
      )}
    </View>
  );
}

export function OpportunityCard({ item, ...props }: OpportunityCardProps): React.ReactNode {
  const { locale, messages } = useLocale();
  const { theme } = useAppTheme();
  const date = formatShortDate(item.createdAt, locale);
  const { sourceCount } = buildOpportunityCardPresentation(item);
  const technologies = item.taxonomy?.technologies;
  const terms = technologies?.length ? technologies : (item.taxonomy?.areas ?? []);
  const stack = terms
    .slice(0, 3)
    .map((term) => formatOpportunityTag(term, locale))
    .join("  ·  ");
  const name = item.community.name || item.repository;
  const [saved, setSaved] = useState(false);
  const dismiss = useCallback(() => setSaved(false), []);
  const Icon = props.isSaved ? BookmarkCheck : Bookmark;
  const badges = [
    props.isNew && messages.jobs.newBadge,
    item.freshness?.status === "stale" && messages.jobs.olderBadge,
    sourceCount > 1 && messages.jobs.sourcesCount.replace("{count}", sourceCount.toLocaleString(locale)),
  ]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <View className="mx-5 mb-[15px] gap-2">
      <View className="rounded-card border border-line bg-paper px-5 pb-5 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${messages.jobs.viewDetails}: ${item.title}`}
          className="min-h-11 justify-center pr-10 active:opacity-60"
          onPress={props.onPress}
        >
          <Text
            numberOfLines={3}
            className="font-display text-card-title font-semibold tracking-[-0.45px] text-foreground"
          >
            {item.title}
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel={props.isSaved ? messages.jobs.unsave : messages.jobs.save}
          accessibilityRole="button"
          accessibilityState={{ selected: props.isSaved }}
          className="absolute right-2 top-2 h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
          onPress={() => {
            setSaved(!props.isSaved);
            props.onToggleSaved();
          }}
        >
          <Icon
            accessibilityElementsHidden
            color={theme.colors["primary-deep"]}
            size={21}
            strokeWidth={1.8}
          />
        </Pressable>
        <View className="flex-row items-center gap-2">
          {!props.hideCommunityIdentity && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.jobs.showCommunityJobs.replace("{name}", name)}
              className="min-h-11 min-w-0 flex-1 flex-row items-center gap-2 active:opacity-60"
              onPress={props.onCommunityPress ?? props.onPress}
            >
              <EntityAvatar name={name} size="small" uri={item.community.avatarUrl} />
              <Text numberOfLines={1} className="shrink font-body text-sm font-medium text-muted-foreground">
                {name}
              </Text>
            </Pressable>
          )}
          {!props.hideAuthorIdentity && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.jobs.showAuthorJobs.replace("{handle}", item.author.handle)}
              className="min-h-11 max-w-[48%] justify-center active:opacity-60"
              onPress={props.onAuthorPress ?? props.onPress}
            >
              <Text numberOfLines={1} className="font-body text-label text-muted-foreground">
                @{item.author.handle}
              </Text>
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={props.onPress}
          accessibilityRole="button"
          accessibilityHint={messages.jobs.viewDetails}
          className="min-h-11 gap-5 pt-1 active:opacity-60"
        >
          <JobFacts item={item} />
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-body text-sm font-medium text-muted-foreground">{stack}</Text>
            {date && <Text className="font-body text-label text-muted-foreground">{date}</Text>}
          </View>
          {badges ? (
            <Text className="font-body text-label font-medium text-primary-deep">{badges}</Text>
          ) : null}
        </Pressable>
      </View>
      {props.isSaved && saved && <SavedNotice onDismiss={dismiss} onUndo={props.onToggleSaved} />}
    </View>
  );
}
