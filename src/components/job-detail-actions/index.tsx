import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Flag,
  Info,
  MoreHorizontal,
  Share2,
  UserRoundX,
} from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SavedNotice } from "@/components/saved-notice";
import { Sheet } from "@/components/sheet";
import { useAppTheme } from "@/contexts/theme";

interface JobDetailActionLabels {
  actions: string;
  back: string;
  blockAuthor: string;
  closeActions: string;
  openOriginal: string;
  report: string;
  save: string;
  share: string;
  sources: string;
}

interface JobDetailActionsProps extends PropsWithChildren {
  isSaved: boolean;
  title: string;
  labels: JobDetailActionLabels;
  onBack: () => void;
  onSources: () => void;
  onHeightChange?: (height: number) => void;
  onOpenOriginal: () => void;
  onReport: () => void;
  onBlockAuthor: () => void;
  onShare: () => void;
  onToggleSaved: () => void;
}

export function JobDetailActions({
  children,
  title,
  isSaved,
  labels,
  onBack,
  onSources,
  onHeightChange,
  onOpenOriginal,
  onReport,
  onBlockAuthor,
  onShare,
  onToggleSaved,
}: JobDetailActionsProps): React.ReactNode {
  const { theme } = useAppTheme();
  const [actionsVisible, setActionsVisible] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const hideConfirmation = useCallback(() => setConfirmation(false), []);
  const pendingAction = useRef<(() => void) | null>(null);
  const closeActions = () => setActionsVisible(false);
  const handleLayout = (event: LayoutChangeEvent) => onHeightChange?.(event.nativeEvent.layout.height);
  const runAction = (action: () => void) => {
    if (Platform.OS === "ios") pendingAction.current = action;
    closeActions();
    if (Platform.OS !== "ios") action();
  };
  const save = () => {
    onToggleSaved();
    setConfirmation(!isSaved);
  };
  const SaveIcon = isSaved ? BookmarkCheck : Bookmark;
  const accent = theme.colors["primary-deep"];
  const actions = [
    { label: labels.save, icon: SaveIcon, perform: save },
    { label: labels.share, icon: Share2, perform: onShare },
    { label: labels.sources, icon: Info, perform: onSources },
    { label: labels.report, icon: Flag, perform: onReport },
    { label: labels.blockAuthor, icon: UserRoundX, perform: onBlockAuthor },
  ];
  return (
    <>
      <View className="mx-5 min-h-[78px] flex-row items-center gap-1 border-b border-line">
        <Pressable
          accessibilityRole="button"
          className="min-h-11 flex-1 flex-row items-center gap-3 active:opacity-60"
          onPress={onBack}
        >
          <ArrowLeft color={accent} size={22} strokeWidth={1.8} />
          <Text className="shrink font-body text-product-body font-semibold text-primary-deep">
            {labels.back}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labels.actions}
          accessibilityState={{ expanded: actionsVisible }}
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
          onPress={() => setActionsVisible(true)}
        >
          <MoreHorizontal accessibilityElementsHidden color={accent} size={23} strokeWidth={1.8} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labels.save}
          accessibilityState={{ selected: isSaved }}
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-primary-soft"
          onPress={save}
        >
          <SaveIcon accessibilityElementsHidden color={accent} size={22} strokeWidth={1.8} />
        </Pressable>
      </View>

      {children}

      {confirmation && isSaved && (
        <View className="px-5 pb-2">
          <SavedNotice onDismiss={hideConfirmation} onUndo={onToggleSaved} />
        </View>
      )}
      <SafeAreaView
        className="border-t border-line bg-paper"
        edges={["bottom"]}
        onLayout={handleLayout}
        testID="job-detail-actions"
      >
        <View className="p-5">
          <Pressable
            accessibilityRole="button"
            className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-pill bg-primary px-3 py-2 active:opacity-70"
            onPress={onOpenOriginal}
          >
            <ExternalLink
              accessibilityElementsHidden
              color={theme.colors["primary-foreground"]}
              size={19}
              strokeWidth={1.8}
            />
            <Text className="shrink text-center font-body text-product-body font-semibold text-primary-foreground">
              {labels.openOriginal}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <Sheet
        title={labels.actions}
        closeLabel={labels.closeActions}
        testID="job-detail-action-sheet"
        onClose={closeActions}
        visible={actionsVisible}
        onDismiss={() => {
          const action = pendingAction.current;
          pendingAction.current = null;
          action?.();
        }}
      >
        <Text className="font-body text-product-body text-muted-foreground">{title}</Text>
        <View>
          {actions.map(({ label, icon: Icon, perform }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={perform === save ? { selected: isSaved } : undefined}
              className="min-h-[58px] flex-row items-center gap-3 border-t border-line py-2 active:opacity-60"
              onPress={() => runAction(perform)}
            >
              <Icon accessibilityElementsHidden color={accent} size={20} strokeWidth={1.8} />
              <Text className="flex-1 font-body text-base font-semibold text-foreground">{label}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  );
}
