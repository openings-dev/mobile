import { Check } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { useAppTheme } from "@/contexts/theme";

interface FilterChipProps {
  icon?: React.ReactNode;
  label: string;
  onPress: () => void;
  selected?: boolean;
}

export function FilterChip({ icon, label, onPress, selected = false }: FilterChipProps): React.ReactNode {
  const { theme } = useAppTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={
        selected
          ? "min-h-11 max-w-full flex-row items-center justify-center gap-2 rounded-control border border-primary-deep bg-primary-soft px-16 py-2 active:opacity-75"
          : "min-h-11 max-w-full flex-row items-center justify-center gap-2 rounded-control border border-line bg-paper px-16 py-2 active:bg-primary-soft"
      }
      onPress={onPress}
    >
      {selected ? (
        <Check accessibilityElementsHidden size={16} strokeWidth={1.8} color={theme.colors["primary-deep"]} />
      ) : (
        icon
      )}
      <Text
        className={
          selected
            ? "shrink font-body text-product-body font-semibold text-primary-deep"
            : "shrink font-body text-product-body font-semibold text-foreground"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
