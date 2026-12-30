import { describe, it, expect } from 'vitest';
import {
  THEME_STORAGE_KEY,
  createThemeController,
  normalizeThemePreference,
  readStoredTheme,
  saveStoredTheme,
  resolveTheme,
} from '../src/utils/theme.js';

function createMockStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    _dump() {
      return Object.fromEntries(data.entries());
    },
  };
}

function createBrokenStorage() {
  return {
    getItem() {
      throw new Error('SecurityError: storage blocked');
    },
    setItem() {
      throw new Error('SecurityError: storage blocked');
    },
    removeItem() {
      throw new Error('SecurityError: storage blocked');
    },
  };
}

function createMockMatchMedia(initialDark = false) {
  let matches = initialDark;
  const listeners = new Set();
  const mql = {
    get matches() {
      return matches;
    },
    addEventListener(event, cb) {
      if (event === 'change') listeners.add(cb);
    },
    removeEventListener(event, cb) {
      if (event === 'change') listeners.delete(cb);
    },
  };
  return {
    matchMediaFn: () => mql,
    triggerChange(nextDark) {
      matches = nextDark;
      for (const cb of listeners) {
        cb({ matches: nextDark });
      }
    },
    listenerCount() {
      return listeners.size;
    },
  };
}

function createMockDocument() {
  const meta = { content: 'light dark' };
  const classes = new Set();
  const dataset = {};
  return {
    meta,
    dataset,
    classes,
    querySelector(selector) {
      if (selector === 'meta[name="color-scheme"]') return meta;
      return null;
    },
    documentElement: {
      dataset,
      classList: {
        add(name) {
          classes.add(name);
        },
        remove(name) {
          classes.delete(name);
        },
        contains(name) {
          return classes.has(name);
        },
      },
    },
  };
}

describe('theme system', () => {
  it('1. defaults to System when no saved preference exists', () => {
    const storage = createMockStorage();
    const mm = createMockMatchMedia(false);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    expect(controller.getState()).toEqual({
      preference: 'system',
      systemTheme: 'light',
      resolvedTheme: 'light',
    });
    expect(doc.meta.content).toBe('light dark');
    expect(doc.dataset.theme).toBe('system');
    expect(doc.dataset.resolvedTheme).toBe('light');
    expect(doc.documentElement.classList.contains('dark')).toBe(false);
    controller.dispose();
  });

  it('2. restores saved Light preference even when device is Dark', () => {
    const storage = createMockStorage({ [THEME_STORAGE_KEY]: 'light' });
    const mm = createMockMatchMedia(true);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    expect(controller.getState()).toEqual({
      preference: 'light',
      systemTheme: 'dark',
      resolvedTheme: 'light',
    });
    expect(doc.meta.content).toBe('light');
    expect(doc.dataset.resolvedTheme).toBe('light');
    expect(doc.documentElement.classList.contains('dark')).toBe(false);
    controller.dispose();
  });

  it('3. restores saved Dark preference even when device is Light', () => {
    const storage = createMockStorage({ [THEME_STORAGE_KEY]: 'dark' });
    const mm = createMockMatchMedia(false);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    expect(controller.getState()).toEqual({
      preference: 'dark',
      systemTheme: 'light',
      resolvedTheme: 'dark',
    });
    expect(doc.meta.content).toBe('dark');
    expect(doc.dataset.resolvedTheme).toBe('dark');
    expect(doc.documentElement.classList.contains('dark')).toBe(true);
    controller.dispose();
  });

  it('4. System mode follows device dark preference', () => {
    const storage = createMockStorage();
    const mm = createMockMatchMedia(true);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    expect(controller.getState().resolvedTheme).toBe('dark');
    expect(doc.meta.content).toBe('light dark');
    expect(doc.dataset.theme).toBe('system');
    expect(doc.documentElement.classList.contains('dark')).toBe(true);
    controller.dispose();
  });

  it('5. switching preferences updates DOM, state, and localStorage (removing key for System)', () => {
    const storage = createMockStorage();
    const mm = createMockMatchMedia(false);
    const doc = createMockDocument();
    const updates = [];

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
      onChange: (state) => updates.push(state),
    });

    controller.setPreference('dark');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(doc.meta.content).toBe('dark');
    expect(doc.documentElement.classList.contains('dark')).toBe(true);

    controller.setPreference('light');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(doc.meta.content).toBe('light');
    expect(doc.documentElement.classList.contains('dark')).toBe(false);

    controller.setPreference('system');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(doc.meta.content).toBe('light dark');
    expect(doc.dataset.theme).toBe('system');
    expect(updates.length).toBe(4);
    controller.dispose();
  });

  it('6. detects OS colour-scheme changes while System mode is active', () => {
    const storage = createMockStorage();
    const mm = createMockMatchMedia(false);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    expect(controller.getState().resolvedTheme).toBe('light');

    mm.triggerChange(true);
    expect(controller.getState().resolvedTheme).toBe('dark');
    expect(doc.documentElement.classList.contains('dark')).toBe(true);

    mm.triggerChange(false);
    expect(controller.getState().resolvedTheme).toBe('light');
    expect(doc.documentElement.classList.contains('dark')).toBe(false);

    controller.dispose();
    expect(mm.listenerCount()).toBe(0);
  });

  it('7. manual Light and Dark preferences are NOT overwritten when device scheme changes', () => {
    const storage = createMockStorage({ [THEME_STORAGE_KEY]: 'dark' });
    const mm = createMockMatchMedia(false);
    const doc = createMockDocument();

    const controller = createThemeController({
      storage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });

    mm.triggerChange(true);
    expect(controller.getState().preference).toBe('dark');
    expect(controller.getState().resolvedTheme).toBe('dark');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    mm.triggerChange(false);
    expect(controller.getState().preference).toBe('dark');
    expect(controller.getState().resolvedTheme).toBe('dark');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    controller.setPreference('light');
    mm.triggerChange(true);
    expect(controller.getState().preference).toBe('light');
    expect(controller.getState().resolvedTheme).toBe('light');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('light');
    controller.dispose();
  });

  it('8. handles invalid stored preferences and inaccessible localStorage gracefully', () => {
    expect(normalizeThemePreference('sepia')).toBe('system');
    expect(normalizeThemePreference(null)).toBe('system');
    expect(normalizeThemePreference(undefined)).toBe('system');
    expect(resolveTheme('invalid', 'dark')).toBe('dark');

    const invalidStorage = createMockStorage({ [THEME_STORAGE_KEY]: 'neon-purple' });
    expect(readStoredTheme(invalidStorage)).toBe('system');

    const brokenStorage = createBrokenStorage();
    expect(readStoredTheme(brokenStorage)).toBe('system');
    expect(saveStoredTheme('dark', brokenStorage)).toBe(false);

    const mm = createMockMatchMedia(true);
    const doc = createMockDocument();
    const controller = createThemeController({
      storage: brokenStorage,
      matchMediaFn: mm.matchMediaFn,
      doc,
    });
    expect(controller.getState().resolvedTheme).toBe('dark');
    expect(() => controller.setPreference('light')).not.toThrow();
    expect(controller.getState().resolvedTheme).toBe('light');
    expect(doc.documentElement.classList.contains('dark')).toBe(false);
    controller.dispose();
  });
});
