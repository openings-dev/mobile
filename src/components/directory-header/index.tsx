import { ArrowDownUp, SlidersHorizontal } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { FilterChip } from "@/components/filter-chip";
import { ScreenHeader } from "@/components/screen-header";
import { SearchField } from "@/components/search-field";
import { SelectionSheet } from "@/components/selection-sheet";
import { Sheet } from "@/components/sheet";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";
import { formatGeography } from "@/domain/openings/presentation";
import { countLabel } from "@/domain/openings/formatting";
import type { DirectoryFilters, DirectorySort } from "@/domain/openings/types";

interface DirectoryHeaderProps {
  entity: "author" | "community";
  count: number;
  countries: string[];
  regions: string[];
  filters: DirectoryFilters;
  onChange: (filters: DirectoryFilters) => void;
  children?: React.ReactNode;
  filtered?: boolean;
}

export function DirectoryHeader({
  entity,
  count,
  countries,
  regions,
  filters,
  onChange,
  children,
  filtered,
}: DirectoryHeaderProps): React.ReactNode {
  const { messages, locale } = useLocale();
  const { theme } = useAppTheme();
  const [sort, setSort] = useState(false);
  const [open, setOpen] = useState(false);
  const copy = entity === "author" ? messages.authors : messages.communities;
  const { common } = messages;
  const selected = filtered || filters.country !== "all" || filters.region !== "all";
  const options = [
    { label: common.sortCount, value: "count" },
    { label: common.sortRecent, value: "recent" },
    { label: common.sortName, value: "name" },
  ] as const;
  return (
    <View>
      <ScreenHeader description={copy.description} title={copy.title} />
      <View className="mx-5 gap-5 pb-3">
        <SearchField
          label={common.search}
          placeholder={copy.searchPlaceholder}
          value={filters.query}
          onChangeText={(query) => onChange({ ...filters, query })}
        />
        <View className="flex-row items-center justify-between gap-2">
          <Text
            accessibilityLiveRegion="polite"
            className="flex-1 font-mono text-sm font-semibold text-foreground"
          >
            {countLabel(count, locale, messages.discovery, entity)}
          </Text>
          {(children || countries.length > 1 || regions.length > 1) && (
            <Pressable
              accessibilityLabel={common.filters}
              accessibilityRole="button"
              accessibilityState={{ selected, expanded: open }}
              onPress={() => setOpen(true)}
              className={`h-11 w-11 items-center justify-center rounded-pill ${selected ? "bg-mint" : ""}`}
            >
              <SlidersHorizontal color={theme.colors["primary-deep"]} size={18} strokeWidth={1.8} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.jobs.sortLabel}
            accessibilityValue={{ text: options.find(({ value }) => value === filters.sort)?.label }}
            className="min-h-11 max-w-[46%] flex-row items-center gap-2"
            onPress={() => setSort(true)}
          >
            <Text className="shrink font-body text-product-body text-muted-foreground">
              {messages.jobs.sortLabel}
            </Text>
            <ArrowDownUp color={theme.colors["muted-foreground"]} size={19} strokeWidth={1.8} />
          </Pressable>
        </View>
      </View>
      <SelectionSheet<DirectorySort>
        mode="single"
        visible={sort}
        title={messages.jobs.sortLabel}
        onClose={() => setSort(false)}
        closeLabel={common.close}
        clearLabel={common.clear}
        applyLabel={common.apply}
        emptyLabel={messages.jobs.workspace.noOptions}
        selectedValues={[filters.sort]}
        options={options}
        onApply={(values) => onChange({ ...filters, sort: values[0] ?? "count" })}
      />
      <Sheet title={common.filters} closeLabel={common.close} visible={open} onClose={() => setOpen(false)}>
        {children}
        {(
          [
            ["region", regions, messages.jobs.regions],
            ["country", countries, messages.jobs.countries],
          ] as const
        ).map(
          ([key, values, label]) =>
            (values.length > 1 || filters[key] !== "all") && (
              <View key={key} className="gap-3">
                <Text className="font-body text-base font-semibold text-foreground">{label}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {["all", ...values].map((value) => (
                    <FilterChip
                      key={value}
                      label={value === "all" ? common.all : formatGeography(value, locale)}
                      selected={filters[key] === value}
                      onPress={() => onChange({ ...filters, region: "all", country: "all", [key]: value })}
                    />
                  ))}
                </View>
              </View>
            ),
        )}
        <Pressable
          className="min-h-[50px] items-center justify-center rounded-pill bg-primary px-3 py-2"
          accessibilityRole="button"
          onPress={() => setOpen(false)}
        >
          <Text className="text-center font-body text-product-body font-semibold text-primary-foreground">
            {common.apply} · {countLabel(count, locale, messages.discovery, entity)}
          </Text>
        </Pressable>
      </Sheet>
    </View>
  );
}
