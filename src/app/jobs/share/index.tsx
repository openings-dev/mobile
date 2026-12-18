import { useRouter } from "expo-router";
import { Share2 } from "lucide-react-native";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ActionButton } from "@/components/action-button";
import { useDiscovery } from "@/contexts/discovery";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";
import { openHttpsUrl, shareUrl } from "@/services/external-actions";
import { buildWebDiscoveryUrl } from "../helpers/share-search";

export function ShareSearchScreen(): React.ReactNode {
  const router = useRouter();
  const { filters } = useDiscovery();
  const { messages, locale } = useLocale();
  const { theme } = useAppTheme();
  const url = buildWebDiscoveryUrl(filters, locale);
  const title = messages.jobs.workspace.shareSearch;
  const failed = () => Alert.alert(messages.discovery.openError);
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerClassName="p-5 pt-10">
        <View className="gap-5 rounded-floating border border-line bg-paper p-6">
          <View className="h-14 w-14 items-center justify-center rounded-pill bg-primary-soft">
            <Share2 color={theme.colors["primary-deep"]} size={24} strokeWidth={1.8} />
          </View>
          <Text
            accessibilityRole="header"
            className="font-display text-section-title font-semibold text-foreground"
          >
            {title}
          </Text>
          <Text className="font-body text-product-body text-muted-foreground">
            {messages.discovery.shareHelp}
          </Text>
          <Text selectable className="font-mono text-label text-primary-deep">
            {url}
          </Text>
          <ActionButton
            primary
            icon="share-2"
            label={messages.common.share}
            onPress={() => void shareUrl(title, url).catch(failed)}
          />
          <ActionButton
            icon="external-link"
            label={messages.discovery.openSearch}
            onPress={() => void openHttpsUrl(url).catch(failed)}
          />
          <ActionButton
            icon="back"
            label={messages.discovery.back}
            onPress={() => router.dismissTo("/jobs")}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
