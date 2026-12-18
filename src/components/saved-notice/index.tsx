import { useRouter } from "expo-router";
import { BookmarkCheck } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";

import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";

interface SavedNoticeProps {
  onDismiss: () => void;
  onUndo: () => void;
}

export function SavedNotice({ onDismiss, onUndo }: SavedNoticeProps): React.ReactNode {
  const router = useRouter();
  const {
    messages: { discovery },
  } = useLocale();
  const { theme } = useAppTheme();
  useEffect(() => {
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [onDismiss]);
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 rounded-control bg-night px-3 py-1.5">
      <View className="min-h-11 grow flex-row items-center gap-2">
        <BookmarkCheck size={18} color={theme.colors.primary} accessibilityElementsHidden />
        <Text
          accessibilityLiveRegion="polite"
          className="shrink font-body text-sm font-semibold text-night-foreground"
        >
          {discovery.saved}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        className="min-h-11 justify-center"
        onPress={() => {
          onDismiss();
          router.push("/saved");
        }}
      >
        <Text className="font-body text-sm font-semibold text-primary">{discovery.viewSaved}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        className="min-h-11 justify-center"
        onPress={() => {
          onDismiss();
          onUndo();
        }}
      >
        <Text className="font-body text-sm font-semibold text-primary">{discovery.undo}</Text>
      </Pressable>
    </View>
  );
}
