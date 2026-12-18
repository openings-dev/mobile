import { useRouter } from "expo-router";
import { BriefcaseBusiness, ChevronRight, CodeXml, MapPin } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ActionButton } from "@/components/action-button";
import { CatalogState } from "@/components/catalog-state";
import { SelectionSheet } from "@/components/selection-sheet";
import { useDiscovery, type FollowedSearch } from "@/contexts/discovery";
import { useLocale } from "@/contexts/locale";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { useAppTheme } from "@/contexts/theme";
import { formatGeography, formatOpportunityTag } from "@/domain/openings/presentation";
import { technologyOptions, values, workModels } from "../helpers/facets";

export function FollowSearchScreen(): React.ReactNode {
  const { filters, followed, hydrated } = useDiscovery();
  const { messages } = useLocale();
  return hydrated ? (
    <Editor initial={followed ?? filters} />
  ) : (
    <CatalogState pending message={messages.common.loading} />
  );
}

function Editor({ initial }: { initial: FollowedSearch }): React.ReactNode {
  const { messages, locale } = useLocale();
  const { theme } = useAppTheme();
  const router = useRouter();
  const { opportunities } = useOpeningsCatalog();
  const { followed, save } = useDiscovery();
  const [draft, setDraft] = useState<FollowedSearch>(() => ({
    technologies: initial.technologies,
    workModels: initial.workModels,
    country: initial.country,
  }));
  const [active, setActive] = useState<keyof FollowedSearch | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const copy = messages.discovery;
  const labels = (values: string[]) =>
    values.map((v) => formatOpportunityTag(v, locale)).join(" · ") || messages.common.all;
  const allCountries = messages.jobs.workspace.allCountries;
  const rows = [
    {
      key: "technologies",
      title: messages.jobs.technologies,
      icon: CodeXml,
      description: labels(draft.technologies),
      options: technologyOptions(opportunities, locale, draft.technologies),
    },
    {
      key: "workModels",
      title: messages.jobs.workModels,
      icon: BriefcaseBusiness,
      description: labels(draft.workModels),
      options: [...new Set([...values(opportunities, workModels), ...draft.workModels])].map((value) => ({
        value,
        label: formatOpportunityTag(value, locale),
      })),
    },
    {
      key: "country",
      title: messages.common.location,
      icon: MapPin,
      description: draft.country === "all" ? allCountries : formatGeography(draft.country, locale),
      options: [
        ...new Set(["all", ...values(opportunities, (item) => [item.jobLocation?.country]), draft.country]),
      ].map((value) => ({ value, label: value === "all" ? allCountries : formatGeography(value, locale) })),
    },
  ] as const;
  const selection = rows.find(({ key }) => key === active);
  const submit = async (search: FollowedSearch | null) => {
    setPending(true);
    try {
      await save(search);
    } catch {
      Alert.alert(messages.safety.storageError);
      return;
    } finally {
      setPending(false);
    }
    if (search) setConfirmed(true);
    else router.dismissTo("/new");
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerClassName="gap-5 p-5">
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            className="font-display text-[31px] font-semibold tracking-[-1px] text-foreground"
          >
            {confirmed ? copy.following : copy.follow}
          </Text>
          <Text className="font-body text-product-body text-muted-foreground">
            {confirmed ? copy.followHelp : copy.followIntro}
          </Text>
        </View>
        <View className="rounded-floating border border-line bg-paper px-5">
          {rows.map(({ key, title, icon: Icon, description }) => (
            <Pressable
              accessibilityLabel={title}
              accessibilityRole="button"
              accessibilityValue={{ text: description }}
              disabled={pending}
              key={key}
              onPress={() => {
                setActive(key);
                setConfirmed(false);
              }}
              className={`min-h-[82px] flex-row items-center gap-3 py-3 active:opacity-60 ${key === "technologies" ? "" : "border-t border-line"}`}
            >
              <Icon color={theme.colors["primary-deep"]} size={21} strokeWidth={1.8} />
              <View className="flex-1 gap-1">
                <Text className="font-body text-base font-semibold text-foreground">{title}</Text>
                <Text className="font-body text-sm text-muted-foreground">{description}</Text>
              </View>
              <ChevronRight color={theme.colors["muted-foreground"]} size={18} />
            </Pressable>
          ))}
        </View>
        {!confirmed && (
          <>
            <Text className="font-body text-product-body text-muted-foreground">{copy.followHelp}</Text>
            <ActionButton
              icon="bell"
              primary
              label={copy.followAction}
              disabled={pending}
              onPress={() => void submit(draft)}
            />
            {followed && (
              <ActionButton
                icon="remove"
                label={copy.unfollow}
                disabled={pending}
                onPress={() => void submit(null)}
              />
            )}
          </>
        )}
        {confirmed && (
          <View className="gap-3">
            <ActionButton
              icon="bell"
              primary
              label={messages.jobs.newOnly}
              onPress={() => router.dismissTo("/new")}
            />
          </View>
        )}
        <ActionButton icon="back" label={copy.back} onPress={() => router.dismissTo("/jobs")} />
      </ScrollView>
      {selection && (
        <SelectionSheet
          visible
          title={selection.title}
          options={selection.options}
          searchLabel={selection.key === "technologies" ? messages.common.search : undefined}
          mode={selection.key === "country" ? "single" : "multiple"}
          selectedValues={selection.key === "country" ? [draft.country] : draft[selection.key]}
          closeLabel={messages.common.close}
          applyLabel={messages.common.apply}
          clearLabel={messages.common.clear}
          emptyLabel={messages.jobs.workspace.noOptions}
          onClose={() => setActive(null)}
          onApply={(chosen) =>
            setDraft({
              ...draft,
              [selection.key]: selection.key === "country" ? (chosen[0] ?? "all") : chosen,
            })
          }
        />
      )}
    </SafeAreaView>
  );
}
