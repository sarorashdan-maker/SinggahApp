"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BRAND } from "@/config/brand";
import { Dictionary, getDictionary } from "@/lib/i18n";
import { DEMO_USERS, KUCHING_DEFAULT_SPAWN } from "@/lib/mock/seedData";
import { nudgeCoordinates, stepToward } from "@/lib/rules/geofence";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Coordinates, DemoPersona, Locale, Profile } from "@/types/quest";

interface AppContextValue {
  userId: string;
  persona: DemoPersona;
  setPersona: (persona: DemoPersona) => void;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Dictionary;
  coords: Coordinates | null;
  gpsStatus: "prompt" | "live" | "simulated" | "denied";
  walkSimEnabled: boolean;
  setWalkSimEnabled: (enabled: boolean) => void;
  setCoords: (c: Coordinates) => void;
  nudge: (dNorth: number, dEast: number) => void;
  walkToward: (target: Coordinates, meters?: number) => void;
  requestLiveGps: () => void;
  dismissLocationExplainer: () => void;
  locationExplainerSeen: boolean;
  mockClockIso: string | null;
  setMockClockIso: (iso: string | null) => void;
  isOffline: boolean;
  syncTick: number;
  notifyDataChanged: () => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AppContext = createContext<AppContextValue | null>(null);

const USER_KEY = "kq_demo_user";
const PERSONA_KEY = "kq_demo_persona";
const CLOCK_KEY = "kq_mock_clock";
const LOCALE_KEY = "kq_locale";
const EXPL_KEY = "kq_loc_explainer_seen";

function setCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=2592000; SameSite=Lax`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [persona, setPersonaState] = useState<DemoPersona>("guest");
  const [userId, setUserId] = useState<string>(DEMO_USERS.guest);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [locale, setLocaleState] = useState<Locale>("en");
  const [walkSimEnabled, setWalkSimEnabled] = useState<boolean>(BRAND.devToolsEnabled);
  const [coords, setCoordsState] = useState<Coordinates | null>(
    BRAND.devToolsEnabled ? KUCHING_DEFAULT_SPAWN : null
  );
  const [gpsStatus, setGpsStatus] = useState<"prompt" | "live" | "simulated" | "denied">(
    BRAND.devToolsEnabled ? "simulated" : "prompt"
  );
  const [locationExplainerSeen, setLocationExplainerSeen] = useState<boolean>(false);
  const [mockClockIso, setMockClockState] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [syncTick, setSyncTick] = useState<number>(0);

  const watchIdRef = useRef<number | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  // Hydrate persisted demo persona, clock, locale & anonymous Supabase session
  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const savedPersona = window.localStorage.getItem(PERSONA_KEY) as DemoPersona | null;
    const savedUser = window.localStorage.getItem(USER_KEY);
    if (savedPersona && savedPersona in DEMO_USERS) {
      setPersonaState(savedPersona);
      setUserId(DEMO_USERS[savedPersona]);
      setCookie(USER_KEY, DEMO_USERS[savedPersona]);
    } else if (savedUser) {
      setUserId(savedUser);
      setCookie(USER_KEY, savedUser);
    } else {
      setCookie(USER_KEY, DEMO_USERS.guest);
    }

    const savedLocale = window.localStorage.getItem(LOCALE_KEY) as Locale | null;
    if (savedLocale === "en" || savedLocale === "ms" || savedLocale === "zh") {
      setLocaleState(savedLocale);
    }

    const savedClock = window.localStorage.getItem(CLOCK_KEY);
    if (savedClock) {
      setMockClockState(savedClock);
      setCookie(CLOCK_KEY, savedClock);
    }

    if (window.localStorage.getItem(EXPL_KEY) === "1") {
      setLocationExplainerSeen(true);
    }

    // Cross-tab realtime sync in mock mode (satisfies Gate 5 multi-tab instant updates)
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("kuching-quest-sync");
      bc.onmessage = () => setSyncTick((n) => n + 1);
      bcRef.current = bc;
    }

    // Supabase anonymous guest-first sign-in (R6) when Supabase env vars are present
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        if (!data.session) {
          await supabase.auth.signInAnonymously().catch(() => {});
        }
      });

      const channel = supabase
        .channel("kq-realtime-updates")
        .on("postgres_changes", { event: "*", schema: "public", table: "offers" }, () =>
          setSyncTick((n) => n + 1)
        )
        .on("postgres_changes", { event: "*", schema: "public", table: "lure_windows" }, () =>
          setSyncTick((n) => n + 1)
        )
        .on("postgres_changes", { event: "*", schema: "public", table: "vouchers" }, () =>
          setSyncTick((n) => n + 1)
        )
        .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, () =>
          setSyncTick((n) => n + 1)
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        bcRef.current?.close();
      };
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      bcRef.current?.close();
    };
  }, []);

  const notifyDataChanged = useCallback(() => {
    setSyncTick((n) => n + 1);
    try {
      bcRef.current?.postMessage({ ts: Date.now() });
    } catch {}
  }, []);

  const apiFetch = useCallback(
    (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      headers.set("x-demo-user-id", userId);
      if (mockClockIso) headers.set("x-mock-clock", mockClockIso);
      return fetch(input, { ...init, headers });
    },
    [userId, mockClockIso]
  );

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiFetch("/api/account", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile || null);
      }
    } catch {}
  }, [apiFetch]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile, syncTick]);

  // Pause GPS watchPosition when tab is hidden (R3 battery rule)
  const startGpsWatch = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("denied");
      return;
    }
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsStatus("live");
        setCoordsState({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      () => {
        setGpsStatus("denied");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (walkSimEnabled) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsStatus("simulated");
      if (!coords) setCoordsState(KUCHING_DEFAULT_SPAWN);
      return;
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (watchIdRef.current !== null && navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
      } else if (gpsStatus === "live") {
        startGpsWatch();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [walkSimEnabled, coords, gpsStatus, startGpsWatch]);

  const requestLiveGps = useCallback(() => {
    setLocationExplainerSeen(true);
    window.localStorage.setItem(EXPL_KEY, "1");
    setWalkSimEnabled(false);
    startGpsWatch();
  }, [startGpsWatch]);

  const dismissLocationExplainer = useCallback(() => {
    setLocationExplainerSeen(true);
    window.localStorage.setItem(EXPL_KEY, "1");
    if (!walkSimEnabled) setGpsStatus("denied");
  }, [walkSimEnabled]);

  const setPersona = useCallback((next: DemoPersona) => {
    setPersonaState(next);
    const uid = DEMO_USERS[next];
    setUserId(uid);
    window.localStorage.setItem(PERSONA_KEY, next);
    window.localStorage.setItem(USER_KEY, uid);
    setCookie(USER_KEY, uid);
    setSyncTick((n) => n + 1);
  }, []);

  const setLocale = useCallback(
    (loc: Locale) => {
      setLocaleState(loc);
      window.localStorage.setItem(LOCALE_KEY, loc);
      apiFetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: loc }),
      }).catch(() => {});
    },
    [apiFetch]
  );

  const setMockClockIso = useCallback((iso: string | null) => {
    setMockClockState(iso);
    if (iso) {
      window.localStorage.setItem(CLOCK_KEY, iso);
      setCookie(CLOCK_KEY, iso);
    } else {
      window.localStorage.removeItem(CLOCK_KEY);
      setCookie(CLOCK_KEY, "");
    }
    setSyncTick((n) => n + 1);
  }, []);

  const setCoords = useCallback((c: Coordinates) => {
    setCoordsState({ ...c, accuracy: c.accuracy ?? 10 });
  }, []);

  const nudge = useCallback((dNorth: number, dEast: number) => {
    setWalkSimEnabled(true);
    setCoordsState((prev) => nudgeCoordinates(prev || KUCHING_DEFAULT_SPAWN, dNorth, dEast));
  }, []);

  const walkToward = useCallback((target: Coordinates, meters = 25) => {
    setWalkSimEnabled(true);
    setCoordsState((prev) => stepToward(prev || KUCHING_DEFAULT_SPAWN, target, meters));
  }, []);

  const t = useMemo(() => getDictionary(locale), [locale]);

  return (
    <AppContext.Provider
      value={{
        userId,
        persona,
        setPersona,
        profile,
        refreshProfile,
        locale,
        setLocale,
        t,
        coords,
        gpsStatus,
        walkSimEnabled,
        setWalkSimEnabled,
        setCoords,
        nudge,
        walkToward,
        requestLiveGps,
        dismissLocationExplainer,
        locationExplainerSeen,
        mockClockIso,
        setMockClockIso,
        isOffline,
        syncTick,
        notifyDataChanged,
        apiFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
