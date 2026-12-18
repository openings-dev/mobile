import { useWindowDimensions, Text, View } from "react-native";

import { ActionButton } from "@/components/action-button";
import { EntityAvatar } from "@/components/entity-avatar";
import { useLocale } from "@/contexts/locale";

interface ProfileHeroProps {
  activityLabel: string;
  activityValue: string;
  avatarUrl?: string | null;
  countLabel: string;
  location?: string;
  status?: string;
  subtitle: string;
  title: string;
  onShare: () => void;
  onOpen: () => void;
  openLabel: string;
}

export function ProfileHero(props: ProfileHeroProps): React.ReactNode {
  const { messages } = useLocale();
  const { width, fontScale } = useWindowDimensions();
  return (
    <View className="mx-5 gap-16 rounded-floating border border-line bg-paper p-5">
      <View className="flex-row items-center gap-3">
        <EntityAvatar name={props.title} size="large" uri={props.avatarUrl} />
        <View className="min-w-0 flex-1 gap-1.5">
          <Text
            accessibilityRole="header"
            className="font-display text-card-title font-semibold text-foreground"
          >
            {props.title}
          </Text>
          <Text selectable className="font-mono text-label text-primary-deep">
            {props.subtitle}
          </Text>
        </View>
      </View>
      <View className="gap-1">
        <Text className="font-body text-product-body text-muted-foreground">
          {[props.countLabel, props.location, props.status].filter(Boolean).join("  ·  ")}
        </Text>
        <Text className="font-body text-sm text-muted-foreground">
          {props.activityLabel} · {props.activityValue}
        </Text>
      </View>
      <View className={width / fontScale < 410 ? "gap-2" : "flex-row gap-2"}>
        <View className="grow">
          <ActionButton primary icon="external-link" label={props.openLabel} onPress={props.onOpen} />
        </View>
        <View className="grow">
          <ActionButton icon="share-2" label={messages.common.share} onPress={props.onShare} />
        </View>
      </View>
    </View>
  );
}
