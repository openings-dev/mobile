import { useRouter } from "expo-router";
import { Menu } from "lucide-react-native";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AppDrawer } from "@/components/app-drawer";
import { BrandWordmark } from "@/components/brand-wordmark";
import { GitHubLink } from "@/components/support-card";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";

export function AppHeader({ current }: { current?: string }): React.ReactNode {
  const router = useRouter();
  const { messages } = useLocale();
  const { theme } = useAppTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const available = width - insets.left - insets.right;
  const compact = available < 360;
  const wordmark = Math.min(163, Math.max(80, available - (compact ? 232 : 266)));

  return (
    <>
      <SafeAreaView className="bg-paper" edges={["top", "left", "right"]}>
        <View
          className={
            compact
              ? "min-h-[72px] flex-row items-center gap-1 border-b border-line px-3 py-3"
              : "min-h-[72px] flex-row items-center gap-3 border-b border-line pl-5 pr-16 py-3"
          }
        >
          <Pressable
            accessibilityLabel={messages.header.brandLabel}
            accessibilityRole="button"
            className="min-h-11 flex-1 justify-center active:opacity-70"
            onPress={() => router.replace("/jobs")}
          >
            <BrandWordmark height={30} width={wordmark} />
          </Pressable>
          <View style={{ width: Math.min(165, available - wordmark - (compact ? 76 : 104)) }}>
            <GitHubLink />
          </View>
          <Pressable
            accessibilityLabel={messages.header.menu}
            accessibilityRole="button"
            accessibilityState={{ expanded: drawerOpen }}
            className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
            onPress={() => setDrawerOpen(true)}
          >
            <Menu color={theme.colors.foreground} size={22} strokeWidth={1.8} />
          </Pressable>
        </View>
      </SafeAreaView>
      {drawerOpen && <AppDrawer current={current} onClose={() => setDrawerOpen(false)} visible />}
    </>
  );
}
