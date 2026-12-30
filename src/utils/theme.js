/**
 * Centralised theme management logic (independent of React so it is cleanly unit-testable).
 * Supports three preferences: 'light', 'dark', and 'system' (default).
 * Only the theme preference is stored in localStorage — never client requests.
 */

export const THEME_STORAGE_KEY = 'briefready-theme';
export const VALID_THEMES = ['light', 'dark', 'system'];
export const DEFAULT_THEME = 'system';
export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

/**
 * Validates and normalises any stored or user-supplied preference string.
 */
export function normalizeThemePreference(value) {
  return value === 'light' || value === 'dark' || value === 'system'
    ? value
    : DEFAULT_THEME;
}

/**
 * Reads the saved preference from storage safely (never throws if storage is blocked).
 */
export function readStoredTheme(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return DEFAULT_THEME;
  }
  try {
    return normalizeThemePreference(storage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

/**
 * Persists a preference safely.
 * Removes the key when returning to 'system' so the browser follows the OS cleanly.
 * Returns true if storage updated successfully, false if unavailable/blocked.
 */
export function saveStoredTheme(preference, storage) {
  const normalized = normalizeThemePreference(preference);
  if (!storage) return false;
  try {
    if (normalized === 'system') {
      if (typeof storage.removeItem === 'function') {
        storage.removeItem(THEME_STORAGE_KEY);
      }
    } else if (typeof storage.setItem === 'function') {
      storage.setItem(THEME_STORAGE_KEY, normalized);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects the current OS/browser colour scheme preference safely.
 */
export function getSystemTheme(matchMediaFn) {
  if (typeof matchMediaFn !== 'function') {
    return 'light';
  }
  try {
    return matchMediaFn(DARK_MEDIA_QUERY)?.matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * Resolves the effective rendered theme ('light' or 'dark').
 */
export function resolveTheme(preference, systemTheme) {
  const normalized = normalizeThemePreference(preference);
  if (normalized === 'light' || normalized === 'dark') {
    return normalized;
  }
  return systemTheme === 'dark' ? 'dark' : 'light';
}

/**
 * Reflects the preference and resolved theme onto <meta name="color-scheme">
 * and <html> dataset/class so CSS tokens, Tailwind dark:, and native UI stay in sync.
 */
export function applyThemeToDocument(doc, preference, resolvedTheme) {
  if (!doc) return;
  const normalized = normalizeThemePreference(preference);
  const resolved = resolvedTheme === 'dark' ? 'dark' : 'light';

  const meta = doc.querySelector?.('meta[name="color-scheme"]');
  if (meta) {
    meta.content = normalized === 'system' ? 'light dark' : normalized;
  }

  const root = doc.documentElement;
  if (!root) return;
  if (root.dataset) {
    root.dataset.theme = normalized;
    root.dataset.resolvedTheme = resolved;
  }
  if (root.classList) {
    if (resolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}

/**
 * Creates a theme controller managing preference state, persistence, DOM sync,
 * and system colour-scheme change listeners.
 */
export function createThemeController({
  storage = null,
  matchMediaFn = null,
  doc = null,
  onChange = null,
} = {}) {
  let preference = readStoredTheme(storage);
  let systemTheme = getSystemTheme(matchMediaFn);
  let resolvedTheme = resolveTheme(preference, systemTheme);

  let mediaQuery = null;
  if (typeof matchMediaFn === 'function') {
    try {
      mediaQuery = matchMediaFn(DARK_MEDIA_QUERY) || null;
    } catch {
      mediaQuery = null;
    }
  }

  const emit = () => {
    resolvedTheme = resolveTheme(preference, systemTheme);
    applyThemeToDocument(doc, preference, resolvedTheme);
    if (typeof onChange === 'function') {
      onChange({ preference, systemTheme, resolvedTheme });
    }
  };

  const handleSystemChange = (event) => {
    systemTheme = event?.matches ? 'dark' : 'light';
    // Never overwrite a pinned 'light' or 'dark' preference.
    // Re-applying only updates the effective theme when in 'system' mode.
    emit();
  };

  if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleSystemChange);
  } else if (mediaQuery && typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(handleSystemChange);
  }

  // Initial sync
  emit();

  return {
    getState() {
      return { preference, systemTheme, resolvedTheme };
    },
    setPreference(nextPreference) {
      preference = normalizeThemePreference(nextPreference);
      saveStoredTheme(preference, storage);
      emit();
      return { preference, systemTheme, resolvedTheme };
    },
    syncFromStorage() {
      preference = readStoredTheme(storage);
      emit();
      return { preference, systemTheme, resolvedTheme };
    },
    dispose() {
      if (!mediaQuery) return;
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleSystemChange);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(handleSystemChange);
      }
    },
  };
}
