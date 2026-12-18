import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

import { FollowSearchScreen } from "@/app/jobs/follow";
import { JobsScreen } from "@/app/jobs";
import { DiscoveryProvider } from "@/contexts/discovery";
import { LocaleProvider } from "@/contexts/locale";
import { ThemeProvider } from "@/contexts/theme";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { makeOpportunity } from "../fixtures/openings";

jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn(), dismissTo: jest.fn() }) }));
jest.mock("@/contexts/candidate-state", () => ({
  useCandidateState: () => ({
    hydrated: true,
    isSaved: () => false,
    savedIds: new Set(),
    previousVisitAt: "2026-08-31T12:00:00Z",
    viewedIds: new Set(["read"]),
  }),
}));
jest.mock("@/contexts/openings-catalog", () => ({ useOpeningsCatalog: jest.fn() }));

function wrap(children: React.ReactNode) {
  return (
    <LocaleProvider>
      <ThemeProvider>
        <DiscoveryProvider>{children}</DiscoveryProvider>
      </ThemeProvider>
    </LocaleProvider>
  );
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(useOpeningsCatalog).mockReturnValue({
    communities: [],
    error: null,
    generatedAt: null,
    isIncremental: false,
    isLoading: false,
    isRefreshing: false,
    loadedPages: 1,
    refresh: jest.fn(),
    status: null,
    totalPages: 1,
    totalResults: 4,
    opportunities: [
      makeOpportunity("new"),
      makeOpportunity("read", { title: "Read job" }),
      makeOpportunity("old", { title: "Old job", createdAt: "2025-05-01T00:00:00Z" }),
      makeOpportunity("other", { title: "Other job", taxonomy: undefined }),
    ],
  });
});

it("keeps a followed search on device and shows only unviewed matches from this visit", async () => {
  const edit = await render(wrap(<FollowSearchScreen />));
  await fireEvent.press(await edit.findByLabelText("Technologies"));
  await fireEvent.press(edit.getByText("React Native"));
  await fireEvent.press(edit.getByText("Show results"));
  await fireEvent.press(edit.getByText("Follow this search"));
  expect(await edit.findByText("Following search")).toBeTruthy();
  await edit.unmount();
  const updates = await render(wrap(<JobsScreen collection="new" />));
  await waitFor(() => expect(updates.getByText("1 job")).toBeTruthy());
  expect(updates.getByText("Senior React Native Engineer")).toBeTruthy();
  expect(updates.queryByText("Read job")).toBeNull();
  expect(updates.queryByText("Old job")).toBeNull();
  expect(updates.queryByText("Other job")).toBeNull();
  await updates.unmount();
  const remove = await render(wrap(<FollowSearchScreen />));
  await fireEvent.press(await remove.findByText("Stop following"));
  await waitFor(async () => expect(await AsyncStorage.getItem("openings:followed-search")).toBeNull());
});
