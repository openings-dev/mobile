import { Text, View } from "react-native";

interface ScreenHeaderProps {
  description: string;
  title: string;
}

export function ScreenHeader({ description, title }: ScreenHeaderProps): React.ReactNode {
  return (
    <View className="gap-3 px-5 py-6">
      <Text
        accessibilityRole="header"
        className="font-display text-[31px] font-semibold leading-[38px] tracking-[-1px] text-foreground"
      >
        {title}
      </Text>
      <Text className="font-body text-product-body text-muted-foreground">{description}</Text>
    </View>
  );
}
