import { Search, X } from "lucide-react-native";
import { Pressable, TextInput, View } from "react-native";

import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";

interface SearchFieldProps {
  label: string;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  placeholder: string;
  value: string;
}

export function SearchField({
  label,
  onChangeText,
  onFocus,
  onBlur,
  onSubmitEditing,
  placeholder,
  value,
}: SearchFieldProps): React.ReactNode {
  const { theme } = useAppTheme();
  const { messages } = useLocale();
  return (
    <View className="min-h-[54px] flex-row items-center gap-3 rounded-control border border-control bg-paper pl-16 pr-1">
      <Search
        size={20}
        strokeWidth={1.8}
        color={theme.colors["muted-foreground"]}
        accessibilityElementsHidden
      />
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        className="min-h-11 min-w-0 flex-1 font-body text-product-body text-foreground"
        onBlur={onBlur}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={theme.colors["muted-foreground"]}
        returnKeyType="search"
        value={value}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.common.clear}
          onPress={() => onChangeText("")}
          className="h-11 w-11 items-center justify-center"
        >
          <X size={18} color={theme.colors["muted-foreground"]} />
        </Pressable>
      )}
    </View>
  );
}
