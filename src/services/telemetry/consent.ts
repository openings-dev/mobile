import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export type AnalyticsConsentState = "undecided" | "granted" | "denied";

const STORAGE_KEY = "openings:analytics-consent";
const STORAGE_VERSION = 1;
const listeners = new Set<(state: AnalyticsConsentState) => void>();
let cachedState: AnalyticsConsentState | null = null;
let revision = 0;

function parseConsent(raw: string | null): AnalyticsConsentState {
  if (!raw) return "undecided";
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (value.version !== STORAGE_VERSION) return "undecided";
    return value.state === "granted" || value.state === "denied"
      ? value.state
      : "undecided";
  } catch {
    return "undecided";
  }
}

export async function readAnalyticsConsent(): Promise<AnalyticsConsentState> {
  if (Platform.OS === "ios") return "denied";
  if (cachedState) return cachedState;
  const startedRevision = revision;
  try {
    const stored = parseConsent(await AsyncStorage.getItem(STORAGE_KEY));
    if (startedRevision === revision) cachedState = stored;
  } catch {
    if (startedRevision === revision) cachedState = "undecided";
  }
  return cachedState ?? "undecided";
}

export function getCachedAnalyticsConsent(): AnalyticsConsentState {
  if (Platform.OS === "ios") return "denied";
  return cachedState ?? "undecided";
}

export async function writeAnalyticsConsent(
  state: Exclude<AnalyticsConsentState, "undecided">,
): Promise<boolean> {
  if (Platform.OS === "ios") return state === "denied";
  const startedRevision = ++revision;
  if (state === "denied") {
    cachedState = state;
    listeners.forEach((listener) => listener(state));
  }
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      state,
      updatedAt: new Date().toISOString(),
      version: STORAGE_VERSION,
    }));
    if (startedRevision === revision) {
      cachedState = state;
      listeners.forEach((listener) => listener(state));
    }
    return true;
  } catch {
    return false;
  }
}

export function subscribeAnalyticsConsent(
  listener: (state: AnalyticsConsentState) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function resetAnalyticsConsentForTests(): void {
  revision += 1;
  cachedState = null;
  listeners.clear();
}
