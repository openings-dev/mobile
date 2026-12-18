import { ArrowUpRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useAppTheme } from "@/contexts/theme";
import { EntityAvatar } from "@/components/entity-avatar";

interface DirectoryCardProps {
  actionLabel: string;
  avatarUrl?: string | null;
  countLabel: string;
  latestActivity?: string | null;
  location?: string;
  onPress: () => void;
  subtitle: string;
  title: string;
}

export function DirectoryCard(props: DirectoryCardProps): React.ReactNode {
  const { theme } = useAppTheme();
  return (
    <Pressable
      accessibilityLabel={`${props.actionLabel}: ${props.title}`}
      accessibilityHint={[props.subtitle, props.location, props.countLabel, props.latestActivity]
        .filter(Boolean)
        .join(", ")}
      accessibilityRole="button"
      className="mx-5 mb-3.5 min-h-[103px] flex-row items-start gap-3 rounded-floating border border-line bg-paper p-[18px] active:bg-primary-soft"
      onPress={props.onPress}
    >
      <EntityAvatar name={props.title} uri={props.avatarUrl} />
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-display text-base font-semibold text-foreground">{props.title}</Text>
        <Text className="font-mono text-metadata text-muted-foreground" numberOfLines={1}>
          {props.subtitle}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-2">
          <Text className="font-body text-sm text-muted-foreground">{props.countLabel}</Text>
          {props.latestActivity && (
            <>
              <Text className="font-body text-sm text-muted-foreground">·</Text>
              <Text className="font-body text-sm text-muted-foreground">{props.latestActivity}</Text>
            </>
          )}
        </View>
      </View>
      <ArrowUpRight
        accessibilityElementsHidden
        size={19}
        strokeWidth={1.8}
        color={theme.colors["primary-deep"]}
      />
    </Pressable>
  );
}
