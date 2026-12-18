import { fireEvent, render } from "@testing-library/react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthorProfileScreen } from "@/app/authors/profile";
import { CommunityProfileScreen } from "@/app/communities/profile";
import { LocaleProvider } from "@/contexts/locale";
import { useCandidateState } from "@/contexts/candidate-state";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { ThemeProvider } from "@/contexts/theme";
import { makeCommunity, makeOpportunity } from "../fixtures/openings";

const mockPush = jest.fn();
const metrics = {
  frame: { width: 390, height: 844, x: 0, y: 0 },
  insets: { top: 47, bottom: 34, left: 0, right: 0 },
};
jest.mock("@/services/telemetry/mixpanel-client", () => ({
  enableAnalytics: jest.fn(),
  disableAnalytics: jest.fn(),
}));
jest.mock("expo-router", () => ({ useRouter: () => ({ back: jest.fn(), push: mockPush }) }));
jest.mock("@/contexts/candidate-state", () => ({ useCandidateState: jest.fn() }));
jest.mock("@/contexts/openings-catalog", () => ({ useOpeningsCatalog: jest.fn() }));

describe("native profiles", () => {
  beforeEach(() => {
    mockPush.mockClear();
    jest.mocked(useCandidateState).mockReturnValue({
      dismissNewMatches: jest.fn(),
      hydrated: true,
      isSaved: () => false,
      markViewed: jest.fn(),
      newMatchesDismissedAt: null,
      previousVisitAt: null,
      savedIds: new Set(),
      toggleSaved: jest.fn(),
      viewedIds: new Set(),
    });
    jest.mocked(useOpeningsCatalog).mockReturnValue({
      communities: [makeCommunity("openings-dev/jobs")],
      error: null,
      generatedAt: null,
      isIncremental: false,
      isLoading: false,
      isRefreshing: false,
      loadedPages: 1,
      opportunities: [
        makeOpportunity("1"),
        makeOpportunity("2", {
          author: { avatarUrl: null, handle: "bob", id: "bob", name: "Bob" },
          repository: "other/jobs",
          community: {
            avatarUrl: null,
            id: "other",
            name: "Other",
            repository: "other/jobs",
            url: "https://github.com/other/jobs",
          },
        }),
      ],
      refresh: jest.fn(),
      status: null,
      totalPages: 1,
      totalResults: 2,
    });
  });

  it("shows only a community's current jobs", async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <LocaleProvider>
          <ThemeProvider>
            <CommunityProfileScreen repository="openings-dev/jobs" />
          </ThemeProvider>
        </LocaleProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getAllByText("openings-dev/jobs")).toHaveLength(1);
    expect(screen.getByText("Posts")).toBeTruthy();
    expect(screen.getByText("Senior React Native Engineer")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Show jobs from @alice"));
    expect(mockPush).toHaveBeenCalledWith("/authors/alice");
  });

  it("shows an author's current jobs", async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <LocaleProvider>
          <ThemeProvider>
            <AuthorProfileScreen handle="alice" />
          </ThemeProvider>
        </LocaleProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getAllByText("@alice")).toHaveLength(1);
    expect(screen.getByText("Posts")).toBeTruthy();
    expect(screen.getByText("Senior React Native Engineer")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Show jobs from Openings"));
    expect(mockPush).toHaveBeenCalledWith("/communities/openings-dev/jobs");
  });
});
