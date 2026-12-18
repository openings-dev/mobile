import { useRouter } from "expo-router";
import { Bell, Bookmark, CodeXml, Search, SlidersHorizontal, X } from "lucide-react-native";
import { useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";

import { FilterChip } from "@/components/filter-chip";
import { SearchField } from "@/components/search-field";
import { SelectionSheet } from "@/components/selection-sheet";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";
import { formatCount } from "@/domain/openings/formatting";
import { formatOpportunityTag } from "@/domain/openings/presentation";
import type { JobFilters, Opportunity } from "@/domain/openings/types";
import type { FoundationMessages } from "@/i18n/types";
import { technologyOptions, workModels } from "../../helpers/facets";
import { activeLabel, type ActiveJobFilter } from "../../helpers/filter-presentation";

interface JobsWorkspaceHeaderProps {
  activeFilters: ActiveJobFilter[];
  filters: JobFilters;
  filtersOpen: boolean;
  items: Opportunity[];
  modalFilterCount: number;
  onChange: (filters: JobFilters) => void;
  onClearFilters: () => void;
  onOpenFilters: () => void;
  onRemoveFilter: (filter: ActiveJobFilter) => void;
  onSubmitSearch: () => void;
  messages: FoundationMessages;
}

export function JobsWorkspaceHeader({
  activeFilters,
  filters,
  filtersOpen,
  items,
  messages,
  modalFilterCount,
  onChange,
  onClearFilters,
  onOpenFilters,
  onRemoveFilter,
  onSubmitSearch,
}: JobsWorkspaceHeaderProps): React.ReactNode {
  const { theme } = useAppTheme();
  const { locale } = useLocale();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  const [stackOpen, setStackOpen] = useState(false);
  const options = technologyOptions(items, locale);
  const recommended = options.find(({ value }) => value === "react-native") ?? options[0];
  const remote = items.some((item) => workModels(item).includes("remote"));
  const workspace = messages.jobs.workspace;
  const tags = activeFilters.filter(({ kind }) => kind !== "sort");
  const suggestions = [...new Set(items.map((item) => item.title))].slice(0, 2);
  const accent = theme.colors["primary-deep"];

  return (
    <View className="gap-[18px] px-5 pb-[26px] pt-[21px]">
      <View className="flex-row items-center gap-1.5">
        <Text
          accessibilityRole="header"
          className="flex-1 font-display text-[30px] font-semibold leading-[38px] tracking-[-1px] text-foreground"
        >
          {messages.jobs.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.jobs.newOnly}
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
          onPress={() => router.push("/new")}
        >
          <Bell accessibilityElementsHidden size={22} color={accent} strokeWidth={1.8} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={workspace.savedJobs}
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
          onPress={() => router.push("/saved")}
        >
          <Bookmark accessibilityElementsHidden size={22} color={accent} strokeWidth={1.8} />
        </Pressable>
      </View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <SearchField
            label={workspace.searchLabel}
            onChangeText={(query) => onChange({ ...filters, query })}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={() => {
              setFocused(false);
              onSubmitSearch();
            }}
            placeholder={messages.jobs.searchPlaceholder}
            value={filters.query}
          />
        </View>
        <Pressable
          accessibilityLabel={messages.common.filters}
          accessibilityRole="button"
          accessibilityState={{ expanded: filtersOpen }}
          accessibilityValue={{ text: formatCount(modalFilterCount, locale) }}
          className="min-h-[54px] w-[57px] items-center justify-center rounded-control border border-control bg-paper active:bg-primary-soft"
          onPress={() => {
            Keyboard.dismiss();
            onOpenFilters();
          }}
        >
          <SlidersHorizontal
            accessibilityElementsHidden
            size={21}
            strokeWidth={1.8}
            color={theme.colors.foreground}
          />
          {modalFilterCount > 0 && (
            <View className="absolute -right-1 -top-1 min-h-5 min-w-5 items-center justify-center rounded-pill bg-primary-deep px-1">
              <Text className="font-mono text-metadata font-semibold text-paper">
                {formatCount(modalFilterCount, locale)}
              </Text>
            </View>
          )}
        </Pressable>
      </View>
      {focused && !filters.query && items.length > 0 && (
        <View className="gap-1 rounded-card border border-line bg-paper p-16">
          <Text className="mb-1 font-body text-sm text-muted-foreground">
            {messages.discovery.suggestions}
          </Text>
          {suggestions.map((title) => (
            <Pressable
              key={title}
              accessibilityRole="button"
              className="min-h-11 flex-row items-center gap-3"
              onPress={() => {
                setFocused(false);
                Keyboard.dismiss();
                onChange({ ...filters, query: title });
              }}
            >
              <Search color={accent} size={17} />
              <Text className="flex-1 font-body text-product-body font-semibold text-foreground">
                {title}
              </Text>
            </Pressable>
          ))}
          {options.length > 0 && (
            <Pressable
              accessibilityRole="button"
              className="min-h-11 flex-row items-center gap-3"
              onPress={() => {
                setFocused(false);
                Keyboard.dismiss();
                setStackOpen(true);
              }}
            >
              <CodeXml size={18} color={accent} />
              <Text className="flex-1 font-body text-product-body font-semibold text-foreground">
                {workspace.chooseStack}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      <View className="flex-row flex-wrap gap-2">
        {tags.length === 0 ? (
          <>
            {remote && (
              <FilterChip
                label={workspace.remote}
                onPress={() => onChange({ ...filters, workModels: ["remote"] })}
              />
            )}
            {recommended && (
              <FilterChip
                label={formatOpportunityTag(recommended.value, locale)}
                onPress={() => onChange({ ...filters, technologies: [recommended.value] })}
              />
            )}
            <FilterChip
              label={messages.discovery.days.replace("{days}", "7")}
              onPress={() => onChange({ ...filters, freshnessDays: 7 })}
            />
          </>
        ) : (
          <>
            {tags.map((filter) => {
              const label = activeLabel(filter, messages, locale);
              return (
                <Pressable
                  key={filter.id}
                  accessibilityLabel={workspace.removeFilter.replace("{filter}", label)}
                  accessibilityRole="button"
                  className="min-h-11 max-w-full flex-row items-center gap-2 rounded-pill bg-mint px-3 py-2 active:opacity-60"
                  onPress={() => onRemoveFilter(filter)}
                >
                  <Text className="shrink font-body text-sm font-semibold text-primary-deep">{label}</Text>
                  <X accessibilityElementsHidden size={15} strokeWidth={1.8} color={accent} />
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              className="min-h-11 justify-center rounded-control border border-control px-5 active:bg-paper"
              onPress={onClearFilters}
            >
              <Text className="font-body text-product-body font-semibold text-foreground">
                {messages.common.clear}
              </Text>
            </Pressable>
          </>
        )}
      </View>
      <SelectionSheet
        applyLabel={messages.common.apply}
        clearLabel={messages.common.clear}
        closeLabel={messages.common.close}
        emptyLabel={workspace.noOptions}
        mode="multiple"
        onApply={(technologies) => onChange({ ...filters, technologies })}
        onClose={() => setStackOpen(false)}
        options={options}
        selectedValues={filters.technologies}
        searchLabel={messages.common.search}
        title={messages.jobs.technologies}
        visible={stackOpen}
      />
    </View>
  );
}
