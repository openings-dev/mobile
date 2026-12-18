import Svg, { Path } from "react-native-svg";
import { Alert, Pressable, Text, View } from "react-native";

import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";
import { openHttpsUrl } from "@/services/external-actions";

const OPENINGS_WEB_REPOSITORY_URL = "https://github.com/openings-dev/web";

export function GitHubLink({ highlighted = false }: { highlighted?: boolean }): React.ReactNode {
  const { messages } = useLocale();
  const { theme, name } = useAppTheme();
  const mint = highlighted || name === "dark";
  const copy = messages.header.support;
  return (
    <Pressable
      accessibilityLabel={copy.action}
      accessibilityHint={copy.ariaLabel}
      accessibilityRole="link"
      className={
        mint
          ? "min-h-11 flex-row items-center justify-center gap-2 rounded-pill bg-primary px-3 py-2 active:opacity-75"
          : "min-h-11 flex-row items-center justify-center gap-2 rounded-pill bg-night px-3 py-2 active:opacity-75"
      }
      onPress={() =>
        void openHttpsUrl(OPENINGS_WEB_REPOSITORY_URL).catch(() => Alert.alert(messages.discovery.openError))
      }
    >
      <Svg
        accessibilityElementsHidden
        focusable={false}
        width={19}
        height={19}
        viewBox="0 0 24 24"
        fill="none"
        stroke={theme.colors[mint ? "primary-foreground" : "paper"]}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
        <Path d="M9 18c-4.51 2-5-2-7-2" />
      </Svg>
      <Text
        className={
          mint
            ? "shrink text-center font-body text-product-body font-semibold text-primary-foreground"
            : "shrink text-center font-body text-product-body font-semibold text-paper"
        }
      >
        {copy.action}
      </Text>
    </Pressable>
  );
}

export function SupportCard(): React.ReactNode {
  const { messages } = useLocale();
  const copy = messages.header.support;
  return (
    <View className="gap-2 rounded-card bg-night p-16">
      <Text className="font-body text-card-title font-semibold text-night-foreground">{copy.title}</Text>
      <Text className="mb-1 font-body text-sm text-night-muted-foreground">{copy.description}</Text>
      <GitHubLink highlighted />
    </View>
  );
}
