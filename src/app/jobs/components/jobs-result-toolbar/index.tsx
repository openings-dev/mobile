import { ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { SelectionSheet, type SelectionOption } from "@/components/selection-sheet";
import { useAppTheme } from "@/contexts/theme";
import { countLabel, formatCount, formatDate } from "@/domain/openings/formatting";
import { formatVisibleResultRange } from "@/domain/openings/presentation";
import type { JobFilters, JobSort } from "@/domain/openings/types";
import type { FoundationMessages } from "@/i18n/types";

interface JobsResultToolbarProps {
  filters: JobFilters;
  generatedAt: string | null;
  isIncremental: boolean;
  loadedPages: number;
  locale: string;
  messages: FoundationMessages;
  onChange: (filters: JobFilters) => void;
  resultCount: number;
  totalPages: number;
  visibleCount: number;
}

function updatedLabel(
  generatedAt: string | null,
  locale: string,
  messages: FoundationMessages,
): string | null {
  if (!generatedAt || Number.isNaN(Date.parse(generatedAt))) return null;
  const elapsedHours = Math.floor((Date.now() - Date.parse(generatedAt)) / 3_600_000);

  if (elapsedHours >= 0 && elapsedHours < 24) {
    return messages.jobs.workspace.updatedHours.replace("{count}", String(elapsedHours));
  }

  const date = formatDate(generatedAt, locale);
  return date ? messages.jobs.workspace.updatedAt.replace("{date}", date) : null;
}

export function JobsResultToolbar({
  filters,
  generatedAt,
  isIncremental,
  loadedPages,
  locale,
  messages,
  onChange,
  resultCount,
  totalPages,
  visibleCount,
}: JobsResultToolbarProps): React.ReactNode {
  const { theme } = useAppTheme();
  const [sortOpen, setSortOpen] = useState(false);
  const sortOptions: readonly SelectionOption<JobSort>[] = [
    { label: messages.common.sortRecent, value: "newest" },
    { label: messages.jobs.oldest, value: "oldest" },
    { label: messages.jobs.updatedSort, value: "updated" },
  ];
  const selectedSort = sortOptions.find(({ value }) => value === filters.sort) ?? sortOptions[0];
  const recency = updatedLabel(generatedAt, locale, messages);
  const range = formatVisibleResultRange(visibleCount, resultCount);
  const resultLabel = messages.jobs.workspace.resultRange
    .replace("{start}", formatCount(range.start, locale))
    .replace("{end}", formatCount(range.end, locale))
    .replace("{count}", formatCount(resultCount, locale));

  return (
    <View className="mx-5 gap-1 border-t border-line pb-5 pt-16">
      <View className="flex-row items-center justify-between gap-3">
        <Text
          accessibilityLabel={resultLabel}
          accessibilityHint={recency ?? undefined}
          accessibilityLiveRegion="polite"
          className="shrink font-mono text-product-body font-semibold text-foreground"
        >
          {countLabel(resultCount, locale, messages.discovery)}
        </Text>
        <Pressable
          accessibilityLabel={messages.jobs.workspace.chooseSort}
          accessibilityRole="button"
          accessibilityValue={{ text: selectedSort?.label }}
          className="min-h-11 max-w-[62%] flex-row items-center gap-2 active:opacity-60"
          onPress={() => setSortOpen(true)}
        >
          <Text className="shrink text-right font-body text-product-body font-medium text-muted-foreground">
            {selectedSort?.label}
          </Text>
          <ChevronDown
            accessibilityElementsHidden
            size={18}
            strokeWidth={1.8}
            color={theme.colors["muted-foreground"]}
          />
        </Pressable>
      </View>
      {isIncremental && (
        <Text accessibilityLiveRegion="polite" className="font-body text-label text-primary-deep">
          {messages.common.incremental} {formatCount(loadedPages, locale)}/{formatCount(totalPages, locale)}
        </Text>
      )}
      <SelectionSheet
        applyLabel={messages.common.apply}
        clearLabel={messages.common.clear}
        closeLabel={messages.common.close}
        emptyLabel={messages.jobs.workspace.noOptions}
        mode="single"
        onApply={(values) => onChange({ ...filters, sort: values[0] ?? "newest" })}
        onClose={() => setSortOpen(false)}
        options={sortOptions}
        selectedValues={[filters.sort]}
        title={messages.jobs.workspace.chooseSort}
        visible={sortOpen}
      />
    </View>
  );
}
