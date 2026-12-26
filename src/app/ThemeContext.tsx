import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: ResolvedTheme;
  isNightTime: boolean;
  toggleTheme: () => void;
}

const OVERRIDE_STORAGE_KEY = 'freshcart_theme_override_v1';

// Automatically activate dark mode from 7:00 PM (19:00) until 6:00 AM (05:59)
export const NIGHT_START_HOUR = 19;
export const NIGHT_END_HOUR = 6;

export function isAfterNightThreshold(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

// Identifies the current day/night window so an override applies cleanly
// without permanently breaking next evening's 7 PM auto-activation.
function getWindowKey(date: Date = new Date()): string {
  const d = new Date(date);
  const hour = d.getHours();
  const isNight = hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
  if (hour < NIGHT_END_HOUR) {
    d.setDate(d.getDate() - 1);
  }
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
  return `${day}:${isNight ? 'night' : 'day'}`;
}

interface StoredOverride {
  windowKey: string;
  theme: ResolvedTheme;
}

function readOverride(windowKey: string): ResolvedTheme | null {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOverride;
    return parsed.windowKey === windowKey ? parsed.theme : null;
  } catch {
    return null;
  }
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Automatically switches to dark mode at 7:00 PM local time (until 6:00 AM).
 * Users can click the toggle anytime to switch between light and dark manually.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [windowKey, setWindowKey] = useState<string>(() => getWindowKey());
  const [override, setOverride] = useState<ResolvedTheme | null>(() =>
    readOverride(getWindowKey())
  );

  const isNightTime = windowKey.endsWith(':night');
  const theme: ResolvedTheme = override ?? (isNightTime ? 'dark' : 'light');

  // Re-check local time every 30s so dark mode activates automatically at 7:00 PM
  useEffect(() => {
    const check = () => {
      const nextKey = getWindowKey();
      setWindowKey((prev) => {
        if (prev !== nextKey) {
          setOverride(readOverride(nextKey));
        }
        return nextKey;
      });
    };
    const interval = window.setInterval(check, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const nextTheme: ResolvedTheme = theme === 'dark' ? 'light' : 'dark';
    const currentKey = getWindowKey();
    setWindowKey(currentKey);
    setOverride(nextTheme);
    try {
      const payload: StoredOverride = { windowKey: currentKey, theme: nextTheme };
      localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const value = useMemo(
    () => ({ theme, isNightTime, toggleTheme }),
    [theme, isNightTime, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
