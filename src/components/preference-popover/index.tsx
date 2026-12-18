import { Check, X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "react-native";

import { useAppTheme } from "@/contexts/theme";

export interface PreferenceOption<TValue extends string> {
  label: string;
  value: TValue;
}

interface PreferencePopoverProps<TValue extends string> {
  closeLabel: string;
  onClose: () => void;
  onSelect: (value: TValue) => void;
  options: readonly PreferenceOption<TValue>[];
  selectedValue: TValue;
  title: string;
  visible: boolean;
}

export function PreferencePopover<TValue extends string>({
  closeLabel,
  onClose,
  onSelect,
  options,
  selectedValue,
  title,
  visible,
}: PreferencePopoverProps<TValue>): React.ReactNode {
  const { theme } = useAppTheme();

  if (!visible) return null;

  return (
    <View accessibilityViewIsModal className="absolute inset-0 z-20 justify-end bg-overlay">
      <Pressable accessible={false} className="absolute inset-0" onPress={onClose} />
      <SafeAreaView
        edges={["bottom", "left", "right"]}
        className="max-h-[86%] w-full rounded-t-editorial bg-paper px-5 pb-3"
      >
        <View className="mt-3 h-[4px] w-10 self-center rounded-pill bg-line" />
        <View className="min-h-[76px] flex-row items-center gap-3">
          <Text
            accessibilityRole="header"
            className="flex-1 font-display text-section-title font-semibold tracking-[-0.8px] text-foreground"
          >
            {title}
          </Text>
          <Pressable
            accessibilityLabel={closeLabel}
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
            onPress={onClose}
          >
            <X color={theme.colors.foreground} size={21} strokeWidth={1.8} />
          </Pressable>
        </View>
        <ScrollView className="shrink">
          {options.map((option) => {
            const selected = option.value === selectedValue;

            return (
              <Pressable
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className={
                  selected
                    ? "my-0.5 min-h-[54px] flex-row items-center gap-3 rounded-control border border-primary-deep bg-primary-soft px-3"
                    : "my-0.5 min-h-[54px] flex-row items-center gap-3 rounded-control border border-transparent px-3"
                }
                key={option.value}
                onPress={() => onSelect(option.value)}
              >
                <View className="w-5 items-center">
                  {selected ? (
                    <Check color={theme.colors["primary-deep"]} size={16} strokeWidth={1.8} />
                  ) : null}
                </View>
                <Text className="shrink font-body text-product-body font-medium text-foreground">
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
