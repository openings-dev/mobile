import { ArrowLeft } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useAppTheme } from "@/contexts/theme";

interface DetailHeaderProps {
  backLabel: string;
  onBack: () => void;
  title: string;
}

export function DetailHeader({ title, backLabel, onBack }: DetailHeaderProps): React.ReactNode {
  const { theme } = useAppTheme();
  return (
    <View className="mx-5 gap-1 pt-3">
      <Pressable
        accessibilityRole="button"
        className="min-h-11 flex-row items-center gap-2 active:opacity-60"
        onPress={onBack}
      >
        <ArrowLeft
          accessibilityElementsHidden
          size={18}
          strokeWidth={1.8}
          color={theme.colors["primary-deep"]}
        />
        <Text className="shrink font-body text-product-body font-semibold text-primary-deep">
          {backLabel}
        </Text>
      </Pressable>
      <Text
        accessibilityRole="header"
        className="font-display text-[31px] font-semibold leading-[38px] tracking-[-1px] text-foreground"
      >
        {title}
      </Text>
    </View>
  );
}
