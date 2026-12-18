import { ArrowRight, Check, ChevronDown, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { FilterChip } from "@/components/filter-chip";
import { SearchField } from "@/components/search-field";
import { Sheet } from "@/components/sheet";
import { useAppTheme } from "@/contexts/theme";
import { createDefaultJobFilters, normalizeDiscoveryText } from "@/domain/openings/discovery";
import { countLabel } from "@/domain/openings/formatting";
import { formatGeography, formatOpportunityTag } from "@/domain/openings/presentation";
import type { JobFilters, Opportunity } from "@/domain/openings/types";
import type { FoundationMessages } from "@/i18n/types";
import { technologyOptions, values, workModels } from "../../helpers/facets";
import { toggleDiscoveryShortcut, type DiscoveryShortcut } from "../../helpers/filter-presentation";

interface JobsFilterModalProps {
  filters: JobFilters;
  items: Opportunity[];
  messages: FoundationMessages;
  locale?: string;
  onChange: (filters: JobFilters) => void;
  onClose: () => void;
  onShortcut: (shortcut: DiscoveryShortcut) => void;
  open: boolean;
  resultCount: number;
}

type MultiKey =
  | "workModels"
  | "areas"
  | "languages"
  | "employmentTypes"
  | "technologies"
  | "seniority"
  | "authors";
type Section = { key: MultiKey; label: string; options: string[] };

export function JobsFilterModal({
  filters,
  items,
  messages,
  locale = "en",
  onChange,
  onClose,
  onShortcut,
  open,
  resultCount,
}: JobsFilterModalProps): React.ReactNode {
  const { theme } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const [picker, setPicker] = useState<"technologies" | "country" | null>(null);
  const [query, setQuery] = useState("");
  const { jobs, common, discovery } = messages;
  const workspace = jobs.workspace;
  const technologies = technologyOptions(items, locale);
  const countries = ["all", ...values(items, (item) => [item.jobLocation?.country])];
  const countryLabel = (country: string) =>
    country === "all" ? workspace.allCountries : formatGeography(country, locale);
  const toggle = (key: MultiKey, value: string) => {
    const prior = filters[key];
    onChange({
      ...filters,
      [key]: prior.includes(value) ? prior.filter((entry) => entry !== value) : [...prior, value],
    });
  };
  const section = ({ key, label, options }: Section): React.ReactNode => {
    if (!options.length) return null;
    const canSearch = key === "technologies";
    return (
      <View key={key} className="gap-3">
        {canSearch ? (
          <Pressable
            accessibilityLabel={workspace.chooseStack}
            accessibilityRole="button"
            className="min-h-11 flex-row items-center justify-between"
            onPress={() => setPicker("technologies")}
          >
            <Text className="flex-1 font-body text-base font-semibold text-foreground">{label}</Text>
            <ChevronRight color={theme.colors["primary-deep"]} size={18} />
          </Pressable>
        ) : (
          <Text className="font-body text-base font-semibold text-foreground">{label}</Text>
        )}
        <View className="flex-row flex-wrap gap-2">
          {options.map((value) => (
            <FilterChip
              key={value}
              label={key === "authors" ? "@" + value : formatOpportunityTag(value, locale)}
              selected={filters[key].includes(value)}
              onPress={() => toggle(key, value)}
            />
          ))}
        </View>
      </View>
    );
  };
  const closePicker = () => {
    setPicker(null);
    setQuery("");
  };
  const shortcuts: [DiscoveryShortcut, string, boolean][] = [
    ["freshness-7", workspace.lastDays.replace("{days}", "7"), filters.freshnessDays === 7],
    ["freshness-30", workspace.lastDays.replace("{days}", "30"), filters.freshnessDays === 30],
    ["freshness-90", workspace.lastDays.replace("{days}", "90"), filters.freshnessDays === 90],
    ["saved", workspace.savedJobs, filters.savedOnly],
    ["new", workspace.newSinceVisit, filters.newOnly],
  ];
  const options = (
    picker === "country" ? countries.map((value) => ({ value, label: countryLabel(value) })) : technologies
  ).filter(({ label }) => normalizeDiscoveryText(label).includes(normalizeDiscoveryText(query)));
  const clear = () => {
    if (picker === "technologies") onChange({ ...filters, technologies: [] });
    else onChange({ ...createDefaultJobFilters(), query: filters.query, sort: filters.sort });
  };
  const footer = (
    <View className="flex-row gap-3 border-t border-line bg-paper p-5">
      <Pressable
        accessibilityRole="button"
        className="min-h-[51px] flex-1 items-center justify-center rounded-control border border-control px-2 py-2"
        onPress={clear}
      >
        <Text className="text-center font-body text-product-body font-semibold text-foreground">
          {common.clear}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        className="min-h-[51px] flex-[2] flex-row items-center justify-center gap-2 rounded-pill bg-primary px-3 py-2"
        onPress={picker ? closePicker : onClose}
      >
        <ArrowRight color={theme.colors["primary-foreground"]} size={18} />
        <Text
          accessibilityLiveRegion="polite"
          className="shrink text-center font-body text-product-body font-semibold text-primary-foreground"
        >
          {discovery.showJobs.replace("{jobs}", countLabel(resultCount, locale, discovery))}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Sheet
      title={
        picker === "technologies"
          ? jobs.technologies
          : picker === "country"
            ? common.location
            : common.filters
      }
      closeLabel={common.close}
      visible={open}
      onClose={picker ? closePicker : onClose}
      footer={picker === "country" ? undefined : footer}
    >
      {picker ? (
        <View className="gap-2">
          <SearchField
            label={common.search}
            placeholder={common.search}
            value={query}
            onChangeText={setQuery}
          />
          {options.length === 0 && (
            <Text className="font-body text-product-body text-muted-foreground">{workspace.noOptions}</Text>
          )}
          {options.map(({ label, value }) => {
            const selected =
              picker === "country" ? filters.country === value : filters.technologies.includes(value);
            return (
              <Pressable
                key={value}
                accessibilityLabel={label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className="min-h-[52px] flex-row items-center gap-2 border-b border-line"
                onPress={() => {
                  if (picker === "country") {
                    onChange({ ...filters, country: value, region: "all" });
                    closePicker();
                  } else toggle("technologies", value);
                }}
              >
                <Text className="flex-1 font-body text-base font-medium text-foreground">{label}</Text>
                {selected && <Check color={theme.colors["primary-deep"]} size={20} />}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          {section({ key: "workModels", label: jobs.workModels, options: values(items, workModels) })}
          {section({
            key: "seniority",
            label: jobs.seniority,
            options: values(items, (item) => item.taxonomy?.seniority ?? []),
          })}
          {section({
            key: "technologies",
            label: jobs.technologies,
            options: [
              ...new Set([...filters.technologies, ...technologies.slice(0, 3).map(({ value }) => value)]),
            ],
          })}
          <Pressable
            accessibilityLabel={workspace.chooseCountry}
            accessibilityRole="button"
            className="min-h-[58px] flex-row items-center gap-2 border-t border-line"
            onPress={() => setPicker("country")}
          >
            <Text className="font-body text-base font-semibold text-foreground">{workspace.country}</Text>
            <Text className="flex-1 text-right font-body text-product-body text-muted-foreground">
              {countryLabel(filters.country)}
            </Text>
            <ChevronDown color={theme.colors["muted-foreground"]} size={18} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            className="min-h-11 flex-row items-center gap-2"
            onPress={() => setExpanded(!expanded)}
          >
            <Text className="flex-1 font-body text-product-body font-semibold text-primary-deep">
              {messages.discovery.moreFilters}
            </Text>
            <ChevronDown size={18} color={theme.colors["primary-deep"]} />
          </Pressable>
          {expanded && (
            <>
              <View className="flex-row flex-wrap gap-2">
                {shortcuts.map(([shortcut, label, selected]) => (
                  <FilterChip
                    key={shortcut}
                    label={label}
                    selected={selected}
                    onPress={() => {
                      onShortcut(shortcut);
                      onChange(toggleDiscoveryShortcut(filters, shortcut));
                    }}
                  />
                ))}
              </View>
              {section({
                key: "areas",
                label: jobs.areas,
                options: values(items, (item) => item.taxonomy?.areas ?? []),
              })}
              {section({
                key: "employmentTypes",
                label: jobs.employmentTypes,
                options: values(items, (item) => item.taxonomy?.employmentTypes ?? []),
              })}
              {section({
                key: "languages",
                label: jobs.languages,
                options: values(items, (item) => item.taxonomy?.languages ?? []),
              })}
              {(["region", "repository"] as const).map((key) => {
                const options = values(items, (item) => [
                  key === "region" ? item.jobLocation?.region : item.repository,
                ]);
                return (
                  options.length > 0 && (
                    <View key={key} className="gap-3">
                      <Text className="font-body text-base font-semibold text-foreground">
                        {key === "region" ? jobs.regions : jobs.repositories}
                      </Text>
                      <View className="flex-row flex-wrap gap-2">
                        {options.map((value) => (
                          <FilterChip
                            key={value}
                            label={key === "region" ? formatGeography(value, locale) : value}
                            selected={filters[key] === value}
                            onPress={() =>
                              onChange({
                                ...filters,
                                [key]: filters[key] === value ? "all" : value,
                                country: key === "region" ? "all" : filters.country,
                              })
                            }
                          />
                        ))}
                      </View>
                    </View>
                  )
                );
              })}
              {section({
                key: "authors",
                label: jobs.authors,
                options: values(items, (item) => [item.author.handle]),
              })}
            </>
          )}
        </>
      )}
    </Sheet>
  );
}
