import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Linking, StyleSheet } from "react-native";
import { SafeAreaProvider, type Metrics } from "react-native-safe-area-context";

import { BlockedAuthorsProvider } from "@/contexts/blocked-authors";
import { AppHeader } from "@/components/app-header";
import { LocaleProvider } from "@/contexts/locale";
import { ThemeProvider } from "@/contexts/theme";
import { resetNotificationConsentForTests } from "@/services/notifications/consent";

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockWithdrawNotifications = jest.fn().mockResolvedValue(true);

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

jest.mock("@/services/notifications/preferences", () => ({
  withdrawNotifications: () => mockWithdrawNotifications(),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const DEFAULT_METRICS: Metrics = {
  frame: { height: 844, width: 390, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 47 },
};

function renderAppHeader(metrics: Metrics = DEFAULT_METRICS) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <LocaleProvider>
        <ThemeProvider>
          <BlockedAuthorsProvider>
            <AppHeader />
          </BlockedAuthorsProvider>
        </ThemeProvider>
      </LocaleProvider>
    </SafeAreaProvider>,
  );
}

// Cold React Native/NativeWind rendering on hosted Intel Macs can exceed Jest's
// five-second default. Keep assertions intact and allow the render to finish
// before cleanup and the next test reset the shared consent mocks.
jest.setTimeout(30_000);

describe("AppHeader", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetNotificationConsentForTests();
    jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    jest.mocked(AsyncStorage.setItem).mockResolvedValue();
  });

  it("opens the web project directly from the visible header", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const screen = await renderAppHeader();
    expect(open).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Star on GitHub"));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith("https://github.com/openings-dev/web");
    open.mockRestore();
  });

  it("links directly to saved jobs, updates and sharing", async () => {
    const screen = await renderAppHeader();
    for (const [title, path] of [
      ["Saved jobs", "/saved"],
      ["New for you", "/new"],
      ["Share search", "/share"],
    ] as const) {
      await fireEvent.press(screen.getByLabelText("Open navigation menu"));
      await fireEvent.press(screen.getByText(title));
      expect(mockPush).toHaveBeenCalledWith(path);
    }
  });

  it("restores a blocked author from the existing navigation menu", async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation(async (key) => (key === "openings:blocked-authors" ? '["alice"]' : null));
    const screen = await renderAppHeader();
    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));
    await fireEvent.press(screen.getByText("Preferences"));
    await fireEvent.press(screen.getByText("Blocked authors"));
    await fireEvent.press(await screen.findByRole("button", { name: "Unblock @alice" }));
    expect(await screen.findByText("No blocked authors.")).toBeTruthy();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith("openings:blocked-authors", "[]");
  });

  it("lets a granted user withdraw job alerts without leaving browsing", async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation(async (key) =>
        key === "openings:notification-consent"
          ? JSON.stringify({ version: 2, state: "granted", updatedAt: "2026-09-16T12:00:00.000Z" })
          : null,
      );
    const screen = await renderAppHeader();
    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));
    await fireEvent.press(screen.getByText("Preferences"));
    await fireEvent.press(await screen.findByRole("button", { name: "Disable job alerts" }));
    await waitFor(() => expect(mockWithdrawNotifications).toHaveBeenCalledTimes(1));
  });

  it("renders the Openings brand and opens the native navigation drawer", async () => {
    const screen = await renderAppHeader();

    expect(await screen.findByLabelText("Openings jobs")).toBeTruthy();
    expect(screen.queryByLabelText("Language")).toBeNull();
    expect(screen.queryByLabelText("Appearance")).toBeNull();

    await fireEvent.press(screen.getByLabelText("Open navigation menu"));
    expect(screen.queryByRole("switch", { name: "Optional product analytics" })).toBeNull();
    expect(screen.getByText("Jobs")).toBeTruthy();
    expect(screen.getByText("Communities")).toBeTruthy();
    expect(screen.getByText("Authors")).toBeTruthy();
    expect(screen.getByText("Support openings.dev")).toBeTruthy();
    expect(screen.getAllByText("Star on GitHub").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByText("Preferences"));
    expect(screen.getByText("Privacy policy")).toBeTruthy();
    expect(screen.getByText("Terms of service")).toBeTruthy();
    expect(screen.getByLabelText("Language")).toBeTruthy();
    expect(screen.getByLabelText("Appearance")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Language"));
    expect(screen.getByText("Choose language")).toBeTruthy();
    expect(screen.getByText("Português")).toBeTruthy();
    await fireEvent.press(screen.getByText("Português"));
    expect(screen.getByText("Português")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Aparência"));
    expect(screen.getByText("Escolha a aparência")).toBeTruthy();
    expect(screen.getByText("Usar configuração do aparelho")).toBeTruthy();
    expect(screen.getByText("Claro")).toBeTruthy();
    expect(screen.getByText("Escuro")).toBeTruthy();
  });

  it("opens legal documents inside the managed content route", async () => {
    const screen = await renderAppHeader();

    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));
    await fireEvent.press(screen.getByText("Preferences"));
    await fireEvent.press(screen.getByText("Privacy policy"));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/web-content",
      params: { kind: "privacy" },
    });
  });

  it("uses the wordmark as a native destination back to Jobs", async () => {
    const screen = await renderAppHeader();

    await fireEvent.press(await screen.findByLabelText("Openings jobs"));
    expect(mockReplace).toHaveBeenCalledWith("/jobs");
  });

  it("closes the navigation drawer with its explicit close control", async () => {
    const screen = await renderAppHeader();

    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));
    await fireEvent.press(screen.getByLabelText("Close navigation menu"));
    expect(screen.queryByText("Support openings.dev")).toBeNull();
  });

  it("keeps the drawer footer scrollable above a compact device safe area", async () => {
    const screen = await renderAppHeader({
      frame: { height: 667, width: 390, x: 0, y: 0 },
      insets: { bottom: 34, left: 0, right: 0, top: 47 },
    });

    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));

    const scrollView = screen.getByTestId("app-drawer-scroll");
    const footer = within(scrollView).getByTestId("app-drawer-footer");

    expect(scrollView.props.contentContainerClassName).toBe("grow");
    expect(StyleSheet.flatten(footer.props.style)).toEqual(expect.objectContaining({ paddingBottom: 50 }));
  });

  it("keeps drawer preferences inside one native modal host on iOS", async () => {
    const screen = await renderAppHeader();

    await fireEvent.press(await screen.findByLabelText("Open navigation menu"));
    await fireEvent.press(screen.getByText("Preferences"));
    await fireEvent.press(screen.getByLabelText("Language"));

    const visibleNativeModalHosts = screen.container.queryAll(
      (element) => element.props.visible === true && typeof element.props.onRequestClose === "function",
    );

    expect(screen.getByText("Choose language")).toBeTruthy();
    expect(visibleNativeModalHosts).toHaveLength(1);
  });
});

jest.mock("@/services/telemetry/mixpanel-client", () => ({
  enableAnalytics: jest.fn().mockResolvedValue(false),
  disableAnalytics: jest.fn(),
}));
