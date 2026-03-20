import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeId = 'light' | 'dark';

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'pos-theme';

export function ThemeProvider({ children, userId }: { children: React.ReactNode; userId?: string }) {
  const [theme, setTheme] = useState<ThemeId>('light');

  const storageKey = userId ? `pos-theme-${userId}` : 'pos-theme';

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'light' || saved === 'dark') setTheme(saved);
    } catch {
      // ignore
    }
  }, [storageKey]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(storageKey, theme);
    } catch {
      // ignore
    }
  }, [theme, storageKey]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (t: ThemeId) => setTheme(t),
      toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

