import { fireEvent, render } from "@testing-library/react-native";

import { DiscoveryProvider } from "@/contexts/discovery";
import { LocaleProvider } from "@/contexts/locale";
import { ThemeProvider } from "@/contexts/theme";
import { useCandidateState } from "@/contexts/candidate-state";
import { useOpeningsCatalog } from "@/contexts/openings-catalog";
import { JobsScreen } from "@/app/jobs";
import { makeOpportunity } from "../fixtures/openings";

const mockPush = jest.fn();
const mockTrackProductEvent = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/services/telemetry/product-events", () => ({
  trackProductEvent: (...args: unknown[]) => mockTrackProductEvent(...args),
}));
jest.mock("@/contexts/candidate-state", () => ({ useCandidateState: jest.fn() }));
jest.mock("@/contexts/openings-catalog", () => ({ useOpeningsCatalog: jest.fn() }));

describe("JobsScreen", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockTrackProductEvent.mockClear();
    jest.mocked(useCandidateState).mockReturnValue({
      dismissNewMatches: jest.fn(),
      hydrated: true,
      isSaved: () => false,
      markViewed: jest.fn(),
      newMatchesDismissedAt: null,
      previousVisitAt: "2026-08-31T12:00:00Z",
      savedIds: new Set(),
      toggleSaved: jest.fn(),
      viewedIds: new Set(),
    });
    jest.mocked(useOpeningsCatalog).mockReturnValue({
      communities: [],
      error: null,
      generatedAt: "2026-09-01T12:00:00Z",
      isIncremental: false,
      isLoading: false,
      isRefreshing: false,
      loadedPages: 2,
      opportunities: [
        makeOpportunity("mobile"),
        makeOpportunity("backend", {
          title: "Backend Java Engineer",
          tags: ["java"],
          taxonomy: {
            areas: ["backend"],
            employmentTypes: [],
            languages: [],
            seniority: ["mid"],
            technologies: ["java"],
            workModels: ["on-site"],
          },
        }),
      ],
      refresh: jest.fn(),
      status: null,
      totalPages: 2,
      totalResults: 2,
    });
  });

  it("keeps quick filters independent and lets you recover from an empty result", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Remote" }));
    const input = screen.getByLabelText("Search jobs");
    await fireEvent.changeText(input, "backend");
    expect(screen.getByText("0 jobs")).toBeTruthy();
    await fireEvent.press(screen.getByText("Remove backend"));
    expect(screen.getByText("1 job")).toBeTruthy();
    expect(screen.getByLabelText("Remove Remote")).toBeTruthy();
    expect(screen.queryByText("Backend Java Engineer")).toBeNull();
  });

  it("opens saved and new results without replacing the jobs screen", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );
    await fireEvent.press(screen.getByLabelText("Saved jobs"));
    expect(mockPush).toHaveBeenCalledWith("/saved");
    await fireEvent.press(screen.getByLabelText("New for you"));
    expect(mockPush).toHaveBeenCalledWith("/new");
  });

  it("tracks a submitted search without sending its text", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );
    const input = screen.getByPlaceholderText("Job title, stack or company");
    await fireEvent.changeText(input, "backend");
    await fireEvent(input, "submitEditing");
    expect(mockTrackProductEvent).toHaveBeenCalledWith("Search Submitted", {
      activeFilterCount: 1,
      locale: "en",
      queryLength: "4-10",
      resultCount: "1-10",
    });
    expect(JSON.stringify(mockTrackProductEvent.mock.calls)).not.toContain("backend");
  });

  it("searches loaded jobs and opens native details", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );

    expect(screen.getByText("Senior React Native Engineer")).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText("Job title, stack or company"), "backend");
    expect(screen.queryByText("Senior React Native Engineer")).toBeNull();
    await fireEvent.press(screen.getByText("Backend Java Engineer"));
    expect(mockPush).toHaveBeenCalledWith("/jobs/backend");
  });

  it("uses the compact web-parity discovery workspace", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );

    expect(screen.getByLabelText("Search jobs")).toBeTruthy();
    expect(screen.getByText("Jobs")).toBeTruthy();
    expect(screen.getByLabelText("Filters")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remote" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "React Native" })).toBeTruthy();
    expect(screen.getByText("7 days")).toBeTruthy();
    expect(screen.getByText("Most recent")).toBeTruthy();
    expect(screen.getByText("2 jobs")).toBeTruthy();
    expect(screen.getByLabelText("Showing 1–2 of 2 jobs")).toBeTruthy();
    expect(screen.queryByText("New matches for you")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Filters"));
    expect(screen.getByText("Country")).toBeTruthy();
    expect(screen.getByLabelText("Choose stack or technology")).toBeTruthy();
  });

  it("keeps content above the Android navigation bar", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );

    expect(screen.getByTestId("jobs-screen").props.edges).toMatchObject({
      bottom: "additive",
      left: "additive",
      right: "additive",
      top: "off",
    });
  });

  it("applies the new-matches suggestion as a visible filter", async () => {
    jest.mocked(useCandidateState).mockReturnValue({
      dismissNewMatches: jest.fn(),
      hydrated: true,
      isSaved: () => false,
      markViewed: jest.fn(),
      newMatchesDismissedAt: null,
      previousVisitAt: "2026-08-31T12:00:00Z",
      savedIds: new Set(),
      toggleSaved: jest.fn(),
      viewedIds: new Set(),
    });
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );

    await fireEvent.press(screen.getByLabelText("Filters"));
    await fireEvent.press(screen.getByText("More filters"));
    await fireEvent.press(screen.getByText("New since last visit"));
    await fireEvent.press(screen.getByRole("button", { name: "View 2 jobs" }));
    expect(screen.getByLabelText("Remove New since last visit")).toBeTruthy();
  });

  it("opens community and author discovery from a job card", async () => {
    const screen = await render(
      <LocaleProvider>
        <ThemeProvider>
          <DiscoveryProvider>
            <JobsScreen />
          </DiscoveryProvider>
        </ThemeProvider>
      </LocaleProvider>,
    );

    await fireEvent.press(screen.getAllByLabelText("Show jobs from Openings")[0]!);
    expect(mockPush).toHaveBeenLastCalledWith("/communities/openings-dev/jobs");

    await fireEvent.press(screen.getAllByLabelText("Show jobs from @alice")[0]!);
    expect(mockPush).toHaveBeenLastCalledWith("/authors/alice");
  });
});
