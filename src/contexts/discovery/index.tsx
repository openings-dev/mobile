import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { createDefaultJobFilters } from "@/domain/openings/discovery";
import { safeFact } from "@/domain/openings/indexed-opportunity";
import type { JobFilters } from "@/domain/openings/types";

const STORAGE_KEY = "openings:followed-search";

export type FollowedSearch = Pick<JobFilters, "country" | "technologies" | "workModels">;

interface DiscoveryContextValue {
  filters: JobFilters;
  setFilters: (filters: JobFilters) => void;
  hydrated: boolean;
  followed: FollowedSearch | null;
  save: (search: FollowedSearch | null) => Promise<void>;
}

function validTerms(values: unknown): values is string[] {
  return (
    Array.isArray(values) && values.every((value) => typeof value === "string" && safeFact(value) === value)
  );
}

function parseFollowed(raw: string | null): FollowedSearch | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (
      data &&
      typeof data === "object" &&
      "version" in data &&
      data.version === 1 &&
      "country" in data &&
      typeof data.country === "string" &&
      safeFact(data.country) === data.country &&
      "workModels" in data &&
      validTerms(data.workModels) &&
      "technologies" in data &&
      validTerms(data.technologies)
    ) {
      return { country: data.country, technologies: data.technologies, workModels: data.workModels };
    }
  } catch {
    return null;
  }
  return null;
}

const DiscoveryContext = createContext<DiscoveryContextValue | null>(null);

export function DiscoveryProvider({ children }: PropsWithChildren): React.ReactNode {
  const [filters, setFilters] = useState(createDefaultJobFilters);
  const [followed, setFollowed] = useState<FollowedSearch | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (active) setFollowed(parseFollowed(raw));
      })
      .catch(() => {
        /* Keep browsing available when the device store is unavailable. */
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = useCallback(async (search: FollowedSearch | null) => {
    if (search) {
      const { country, technologies, workModels } = search;
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, country, technologies, workModels }),
      );
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
    setFollowed(search);
  }, []);
  const value = useMemo(
    () => ({ filters, setFilters, followed, hydrated, save }),
    [filters, followed, hydrated, save],
  );

  return <DiscoveryContext.Provider value={value}>{children}</DiscoveryContext.Provider>;
}

export function useDiscovery(): DiscoveryContextValue {
  const context = useContext(DiscoveryContext);
  if (!context) throw new Error("useDiscovery requires DiscoveryProvider");
  return context;
}
