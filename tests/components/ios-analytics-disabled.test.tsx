import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, waitFor } from "@testing-library/react-native";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AnalyticsConsentBanner } from "@/components/analytics-consent-banner";
import { AnalyticsPreference } from "@/components/analytics-preference";
import { NotificationConsentPrompt } from "@/components/notification-consent-prompt";
import { LocaleProvider } from "@/contexts/locale";
import { resetNotificationConsentForTests } from "@/services/notifications/consent";
import { getCachedAnalyticsConsent, readAnalyticsConsent, resetAnalyticsConsentForTests, writeAnalyticsConsent } from "@/services/telemetry/consent";
import { enableAnalytics, resetMixpanelClientForTests, sendProductEvent } from "@/services/telemetry/mixpanel-client";

const mockInit = jest.fn();
const mockTrack = jest.fn();
jest.mock("mixpanel-react-native", () => ({ Mixpanel: jest.fn().mockImplementation(() => ({ init: mockInit, track: mockTrack, setUseIpAddressForGeolocation: jest.fn(), optInTracking: jest.fn() })) }));
jest.mock("@/services/notifications", () => ({ acceptNotifications: jest.fn(), declineNotifications: jest.fn() }));
const originalOS = Platform.OS;
const originalToken = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;

beforeEach(async () => {
  Platform.OS = "ios";
  await AsyncStorage.clear();
  resetAnalyticsConsentForTests();
  resetMixpanelClientForTests();
  resetNotificationConsentForTests();
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = "configured-token";
});
afterEach(() => { Platform.OS = originalOS; process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = originalToken; });

it("does not initialize or send Mixpanel events even when a token is configured", async () => {
  expect(await enableAnalytics()).toBe(false);
  sendProductEvent("Job Viewed", {});
  expect(mockInit).not.toHaveBeenCalled();
  expect(mockTrack).not.toHaveBeenCalled();
});

it("ignores previously granted consent and refuses to enable iOS analytics", async () => {
  await AsyncStorage.setItem("openings:analytics-consent", JSON.stringify({ version: 1, state: "granted" }));
  expect(await readAnalyticsConsent()).toBe("denied");
  expect(getCachedAnalyticsConsent()).toBe("denied");
  expect(await writeAnalyticsConsent("granted")).toBe(false);
});

it("shows notification choice without an analytics prompt or setting on fresh install", async () => {
  const screen = await render(
    <SafeAreaProvider initialMetrics={{ frame: { height: 844, width: 390, x: 0, y: 0 }, insets: { bottom: 0, left: 0, right: 0, top: 0 } }}>
      <LocaleProvider><AnalyticsConsentBanner /><AnalyticsPreference /><NotificationConsentPrompt /></LocaleProvider>
    </SafeAreaProvider>,
  );
  await waitFor(() => expect(screen.getByText("New job alerts")).toBeTruthy());
  expect(screen.queryByText("Improve Openings")).toBeNull();
  expect(screen.queryByRole("switch", { name: "Optional product analytics" })).toBeNull();
  expect(mockInit).not.toHaveBeenCalled();
});
