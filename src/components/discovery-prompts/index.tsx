import { usePathname } from "expo-router";
import type { PropsWithChildren } from "react";
import { ScrollView } from "react-native";

// Keep first-run decisions in the Jobs layout, outside the list and its detail routes.
export function DiscoveryPrompts({ children }: PropsWithChildren): React.ReactNode {
  const pathname = usePathname();
  if (pathname !== "/jobs" && pathname !== "/jobs/") return null;
  return (
    <ScrollView className="max-h-[45%] grow-0 bg-paper" keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}
