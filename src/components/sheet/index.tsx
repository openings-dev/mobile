import { X } from "lucide-react-native";
import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppTheme } from "@/contexts/theme";

interface SheetProps extends PropsWithChildren {
  title: string;
  closeLabel: string;
  onClose: () => void;
  visible: boolean;
  footer?: React.ReactNode;
  onDismiss?: () => void;
  testID?: string;
}

export function Sheet({
  title,
  visible,
  closeLabel,
  onClose,
  onDismiss,
  testID,
  children,
  footer,
}: SheetProps): React.ReactNode {
  const { theme } = useAppTheme();
  return (
    <Modal
      animationType="fade"
      transparent
      onRequestClose={onClose}
      onDismiss={onDismiss}
      visible={visible}
      testID={testID}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-overlay"
      >
        <Pressable accessible={false} className="absolute inset-0" onPress={onClose} />
        <SafeAreaView
          accessibilityViewIsModal
          className="max-h-[90%] w-full max-w-[600px] self-center rounded-t-editorial bg-paper"
          edges={["left", "right", "bottom"]}
        >
          <View className="mt-2.5 h-[4px] w-10 self-center rounded-pill bg-line" />
          <View className="min-h-[74px] flex-row items-center justify-between gap-2 pl-6 pr-16">
            <Text
              accessibilityRole="header"
              className="flex-1 font-display text-section-title font-semibold tracking-[-0.8px] text-foreground"
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
            >
              <X accessibilityElementsHidden color={theme.colors.foreground} strokeWidth={1.8} size={21} />
            </Pressable>
          </View>
          <ScrollView
            className="shrink"
            contentContainerClassName="gap-6 px-6 pb-6"
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
