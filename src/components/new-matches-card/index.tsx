import { Bell, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useAppTheme } from "@/contexts/theme";
import type { FoundationMessages } from "@/i18n/types";

interface NewMatchesCardProps {
  copy: FoundationMessages["jobs"]["newMatches"];
  onDismiss: () => void;
  onShow: () => void;
}

export function NewMatchesCard({ copy, onDismiss, onShow }: NewMatchesCardProps): React.ReactNode {
  const { theme } = useAppTheme();
  return (
    <View className="mx-5 mb-5 flex-row items-center rounded-card bg-primary-soft pl-16 pr-1">
      <Pressable
        accessibilityHint={copy.privacy}
        accessibilityRole="button"
        className="min-h-11 flex-1 flex-row items-center gap-3 py-3"
        onPress={onShow}
      >
        <Bell accessibilityElementsHidden color={theme.colors["primary-deep"]} size={20} strokeWidth={1.8} />
        <View className="flex-1">
          <Text className="font-body text-product-body font-semibold text-foreground">{copy.title}</Text>
          <Text className="font-body text-sm text-primary-deep">{copy.action}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityLabel={copy.dismiss}
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center"
        onPress={onDismiss}
      >
        <X accessibilityElementsHidden color={theme.colors["muted-foreground"]} size={18} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}
