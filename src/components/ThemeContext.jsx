import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  THEME_STORAGE_KEY,
  createThemeController,
  getSystemTheme,
  readStoredTheme,
  resolveTheme,
} from '../utils/theme.js';

const ThemeContext = createContext({
  preference: 'system',
  systemTheme: 'light',
  resolvedTheme: 'light',
  setPreference: () => {},
});

function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getInitialState() {
  const storage = getBrowserStorage();
  const matchMediaFn =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia.bind(window)
      : null;
  const preference = readStoredTheme(storage);
  const systemTheme = getSystemTheme(matchMediaFn);
  return {
    preference,
    systemTheme,
    resolvedTheme: resolveTheme(preference, systemTheme),
  };
}

export function ThemeProvider({ children }) {
  const [themeState, setThemeState] = useState(getInitialState);
  const controllerRef = useRef(null);

  useEffect(() => {
    const controller = createThemeController({
      storage: getBrowserStorage(),
      matchMediaFn:
        typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null,
      doc: document,
      onChange: (next) => setThemeState(next),
    });
    controllerRef.current = controller;

    // Keep preference in sync across open tabs
    const handleStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        controller.syncFromStorage();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const value = useMemo(
    () => ({
      ...themeState,
      setPreference: (next) => {
        if (controllerRef.current) {
          controllerRef.current.setPreference(next);
        }
      },
    }),
    [themeState],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
