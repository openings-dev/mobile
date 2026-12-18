import type { SupportedLocale } from "@openingshq/core";
import { useRouter } from "expo-router";
import {
  BriefcaseBusiness,
  BellOff,
  ChevronRight,
  ArrowLeft,
  Bell,
  Bookmark,
  Settings,
  Share2,
  FileLock2,
  Globe2,
  Moon,
  Sun,
  ScrollText,
  AtSign,
  UsersRound,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBlockedAuthors } from "@/contexts/blocked-authors";
import { AnalyticsPreference } from "@/components/analytics-preference";
import { BrandWordmark } from "@/components/brand-wordmark";
import { PreferencePopover, type PreferenceOption } from "@/components/preference-popover";
import { GitHubLink, SupportCard } from "@/components/support-card";
import { useLocale } from "@/contexts/locale";
import { useAppTheme, type ThemePreference } from "@/contexts/theme";
import {
  readNotificationConsent,
  subscribeNotificationConsent,
  type NotificationConsentState,
} from "@/services/notifications/consent";
import { withdrawNotifications } from "@/services/notifications/preferences";

const LOCALE_OPTIONS = [
  { label: "English", value: "en" },
  { label: "Português", value: "pt-BR" },
  { label: "Español", value: "es" },
  { label: "Italiano", value: "it" },
  { label: "Français", value: "fr" },
  { label: "Deutsch", value: "de" },
] as const satisfies readonly PreferenceOption<SupportedLocale>[];

const LOCALE_NAMES: Record<SupportedLocale, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  "pt-BR": "Português",
};

const DRAWER_FOOTER_PADDING = 16;

interface AppDrawerProps {
  current?: string;
  onClose: () => void;
  visible: boolean;
}

export function AppDrawer({ onClose, visible, current }: AppDrawerProps): React.ReactNode {
  const router = useRouter();
  const { blockedHandles, hydrated, unblockAuthor } = useBlockedAuthors();
  const [settings, setSettings] = useState(false);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [unblockPending, setUnblockPending] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { locale, messages, setLocale } = useLocale();
  const { name, preference, setPreference, theme } = useAppTheme();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [notificationConsent, setNotificationConsent] = useState<NotificationConsentState | null>(null);
  const [notificationPending, setNotificationPending] = useState(false);

  useEffect(() => {
    let active = true;
    void readNotificationConsent().then((state) => {
      if (active) setNotificationConsent(state);
    });
    const unsubscribe = subscribeNotificationConsent(setNotificationConsent);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const themeOptions: readonly PreferenceOption<ThemePreference>[] = [
    { label: messages.header.system, value: "system" },
    { label: messages.header.light, value: "light" },
    { label: messages.header.dark, value: "dark" },
  ];
  const navigationItems = [
    { href: "/jobs", icon: BriefcaseBusiness, label: messages.jobs.title },
    { href: "/saved", icon: Bookmark, label: messages.jobs.workspace.savedJobs },
    { href: "/new", icon: Bell, label: messages.jobs.newOnly },
    { href: "/communities", icon: UsersRound, label: messages.communities.title },
    { href: "/authors", icon: AtSign, label: messages.authors.title },
  ] as const;

  const close = () => {
    setSettings(false);
    setBlockedOpen(false);
    setLanguageOpen(false);
    setAppearanceOpen(false);
    onClose();
  };

  const open = (path: "/jobs" | "/communities" | "/authors" | "/saved" | "/new" | "/share" | "/follow") => {
    close();
    if (path === "/" + current) return;
    if (path === "/jobs" || path === "/communities" || path === "/authors") router.replace(path);
    else router.push(path);
  };
  const dismiss = () => {
    if (appearanceOpen) setAppearanceOpen(false);
    else if (languageOpen) setLanguageOpen(false);
    else if (settings) setSettings(false);
    else close();
  };
  const copy = messages.discovery;
  const accent = theme.colors["primary-deep"];
  const entries = [
    {
      icon: name === "dark" ? Moon : Sun,
      label: messages.header.appearanceLabel,
      detail: themeOptions.find((item) => item.value === preference)?.label,
      onPress: () => setAppearanceOpen(true),
    },
    {
      icon: Globe2,
      label: messages.localeLabel,
      detail: LOCALE_NAMES[locale],
      onPress: () => setLanguageOpen(true),
    },
    { icon: Bell, label: messages.jobs.newOnly, detail: copy.follow, onPress: () => open("/follow") },
    {
      icon: Bookmark,
      label: messages.jobs.workspace.savedJobs,
      detail: copy.local,
      onPress: () => open("/saved"),
    },
  ];
  return (
    <Modal animationType="fade" onRequestClose={dismiss} transparent visible={visible}>
      <View className="flex-1 flex-row justify-end bg-overlay">
        <Pressable accessible={false} onPress={close} className="absolute inset-0" />
        <View accessibilityViewIsModal className="h-full w-full max-w-[560px] bg-paper">
          <View
            className="flex-1"
            style={{ paddingLeft: insets.left, paddingRight: insets.right, paddingTop: insets.top }}
          >
            <View className="min-h-[72px] flex-row items-center justify-between border-b border-line px-16">
              <BrandWordmark height={32} width={149} />
              <Pressable
                accessibilityLabel={messages.header.closeMenu}
                accessibilityRole="button"
                className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
                onPress={close}
              >
                <X color={theme.colors.foreground} size={20} strokeWidth={1.8} />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerClassName="grow"
              key={settings ? "settings" : "menu"}
              testID="app-drawer-scroll"
            >
              {!settings ? (
                <>
                  <View className="px-16 pt-6">
                    {navigationItems.map(({ href, icon: Icon, label }) => {
                      const selected = href === "/" + current;
                      return (
                        <Pressable
                          key={href}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          className={`min-h-[54px] flex-row items-center gap-16 rounded-control px-3 active:opacity-60 ${selected ? "bg-primary-soft" : ""}`}
                          onPress={() => open(href)}
                        >
                          <Icon color={accent} size={21} strokeWidth={1.8} />
                          <Text className="flex-1 font-body text-base font-semibold text-foreground">
                            {label}
                          </Text>
                          <ChevronRight color={theme.colors["muted-foreground"]} size={19} />
                        </Pressable>
                      );
                    })}
                    <View className="mx-2 my-3 border-t border-line" />
                    {[
                      { icon: Settings, label: copy.preferences, onPress: () => setSettings(true) },
                      {
                        icon: Share2,
                        label: messages.jobs.workspace.shareSearch,
                        onPress: () => open("/share"),
                      },
                    ].map(({ icon: Icon, label, onPress }) => (
                      <Pressable
                        key={label}
                        accessibilityRole="button"
                        className="min-h-[54px] flex-row items-center gap-16 rounded-control px-3 active:bg-primary-soft"
                        onPress={onPress}
                      >
                        <Icon color={accent} size={21} strokeWidth={1.8} />
                        <Text className="flex-1 font-body text-base font-semibold text-foreground">
                          {label}
                        </Text>
                        <ChevronRight color={theme.colors["muted-foreground"]} size={19} />
                      </Pressable>
                    ))}
                  </View>
                  <View
                    className="mt-auto px-6 pt-6"
                    style={{ paddingBottom: insets.bottom + DRAWER_FOOTER_PADDING }}
                    testID="app-drawer-footer"
                  >
                    <SupportCard />
                  </View>
                </>
              ) : (
                <View className="gap-5 p-5" style={{ paddingBottom: insets.bottom + DRAWER_FOOTER_PADDING }}>
                  <Pressable
                    className="min-h-11 flex-row items-center gap-2"
                    accessibilityRole="button"
                    onPress={() => setSettings(false)}
                  >
                    <ArrowLeft color={accent} size={18} />
                    <Text className="font-body text-product-body font-semibold text-primary-deep">
                      {copy.menu}
                    </Text>
                  </Pressable>
                  <View className="gap-2">
                    <Text
                      accessibilityRole="header"
                      className="font-display text-[31px] font-semibold tracking-[-1px] text-foreground"
                    >
                      {copy.preferences}
                    </Text>
                    <Text className="font-body text-product-body text-muted-foreground">{copy.local}</Text>
                  </View>
                  <View className="rounded-floating border border-line px-5">
                    {entries.map(({ icon: Icon, label, detail, onPress }, index) => (
                      <Pressable
                        key={label}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityValue={{ text: detail }}
                        className={`min-h-[82px] flex-row items-center gap-3 py-3 active:opacity-75 ${index ? "border-t border-line" : ""}`}
                        onPress={onPress}
                      >
                        <Icon color={accent} size={21} strokeWidth={1.8} />
                        <View className="flex-1 gap-1">
                          <Text className="font-body text-base font-semibold text-foreground">{label}</Text>
                          <Text className="font-body text-sm text-muted-foreground">{detail}</Text>
                        </View>
                        <ChevronRight size={19} color={theme.colors["muted-foreground"]} />
                      </Pressable>
                    ))}
                  </View>
                  <GitHubLink />
                  <View className="gap-1">
                    {(
                      [
                        { icon: FileLock2, kind: "privacy", label: messages.legal.privacy },
                        { icon: ScrollText, kind: "terms", label: messages.legal.terms },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;

                      return (
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-11 flex-row items-center gap-3 rounded-control px-3"
                          key={item.kind}
                          onPress={() => {
                            router.push({
                              pathname: "/web-content",
                              params: { kind: item.kind },
                            });
                            close();
                          }}
                        >
                          <Icon color={theme.colors["muted-foreground"]} size={18} strokeWidth={1.8} />
                          <Text className="font-body text-product-body font-medium text-foreground">
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View className="gap-2">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: blockedOpen }}
                      className="min-h-11 justify-center rounded-control px-3"
                      onPress={() => setBlockedOpen(!blockedOpen)}
                    >
                      <Text className="font-body text-product-body font-medium text-foreground">
                        {messages.safety.blockedAuthors}
                      </Text>
                    </Pressable>
                    {blockedOpen ? (
                      <View className="gap-2 px-3">
                        <Text className="font-body text-metadata text-muted-foreground">
                          {messages.safety.blockedDescription}
                        </Text>
                        {blockedHandles.size === 0 ? (
                          <Text className="font-body text-metadata text-muted-foreground">
                            {hydrated ? messages.safety.noneBlocked : messages.common.loading}
                          </Text>
                        ) : null}
                        {[...blockedHandles].sort().map((handle) => (
                          <Pressable
                            key={handle}
                            accessibilityRole="button"
                            className="min-h-11 justify-center rounded-control border border-line bg-paper px-3 py-2 disabled:opacity-50"
                            disabled={unblockPending !== null}
                            onPress={() => {
                              setUnblockPending(handle);
                              void unblockAuthor(handle)
                                .catch(() => Alert.alert(messages.safety.storageError))
                                .finally(() => setUnblockPending(null));
                            }}
                          >
                            <Text className="font-body text-label text-foreground">
                              {messages.safety.unblock.replace("{handle}", handle)}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                  <AnalyticsPreference />
                  {notificationConsent === "granted" ? (
                    <Pressable
                      accessibilityLabel={messages.notificationConsent.disable}
                      accessibilityRole="button"
                      className="min-h-11 flex-row items-center gap-3 rounded-control border border-line bg-paper px-3 disabled:opacity-50"
                      disabled={notificationPending}
                      onPress={() => {
                        setNotificationPending(true);
                        void withdrawNotifications()
                          .then((succeeded) => {
                            if (!succeeded) setNotificationPending(false);
                          })
                          .catch(() => setNotificationPending(false));
                      }}
                    >
                      <BellOff color={theme.colors["muted-foreground"]} size={18} strokeWidth={1.8} />
                      <Text className="font-body text-product-body font-medium text-foreground">
                        {messages.notificationConsent.disable}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              )}
            </ScrollView>
          </View>
          <PreferencePopover
            closeLabel={messages.common.close}
            onClose={() => setLanguageOpen(false)}
            onSelect={(nextLocale) => {
              setLocale(nextLocale);
              setLanguageOpen(false);
            }}
            options={LOCALE_OPTIONS}
            selectedValue={locale}
            title={messages.header.languageTitle}
            visible={languageOpen}
          />
          <PreferencePopover
            closeLabel={messages.common.close}
            onClose={() => setAppearanceOpen(false)}
            onSelect={(nextPreference) => {
              setPreference(nextPreference);
              setAppearanceOpen(false);
            }}
            options={themeOptions}
            selectedValue={preference}
            title={messages.header.appearanceTitle}
            visible={appearanceOpen}
          />
        </View>
      </View>
    </Modal>
  );
}
