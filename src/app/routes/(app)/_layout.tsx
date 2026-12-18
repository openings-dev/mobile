import { Stack } from "expo-router";

import { DiscoveryProvider } from "@/contexts/discovery";
import { AppHeader } from "@/components/app-header";
import { useLocale } from "@/contexts/locale";
import { useAppTheme } from "@/contexts/theme";

export default function AppShellLayout(): React.ReactNode {
  const { messages } = useLocale();
  const { theme } = useAppTheme();

  return (
    <DiscoveryProvider>
      <Stack
        screenOptions={{
          contentStyle: {
            backgroundColor: theme.colors.canvas,
          },
          header: ({ route }) => <AppHeader current={route.name} />,
          headerShown: true,
        }}
      >
        <Stack.Screen name="jobs" options={{ title: messages.jobs.title }} />
        <Stack.Screen name="communities" options={{ title: messages.communities.title }} />
        <Stack.Screen name="authors" options={{ title: messages.authors.title }} />
        <Stack.Screen name="new" options={{ title: messages.jobs.newOnly }} />
        <Stack.Screen name="saved" options={{ title: messages.jobs.workspace.savedJobs }} />
        <Stack.Screen name="share" options={{ title: messages.jobs.workspace.shareSearch }} />
        <Stack.Screen name="follow" options={{ title: messages.discovery.follow }} />
      </Stack>
    </DiscoveryProvider>
  );
}
