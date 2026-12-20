import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { selectThemeState } from '../redux/themeSlice';

const FALLBACK = {
  primary: '#0891b2',
  accent: '#22d3ee',
  foreground: '#e2e8f0',
  muted: '#94a3b8',
  border: '#334155',
};

/** Read chart colors from :root CSS variables (after applyTheme). */
export function readChartThemeColors() {
  if (typeof document === 'undefined') {
    return { ...FALLBACK };
  }
  const root = getComputedStyle(document.documentElement);
  const pick = (name, fallback) => root.getPropertyValue(name).trim() || fallback;
  return {
    primary: pick('--color-primary', FALLBACK.primary),
    accent: pick('--color-accent', FALLBACK.accent),
    foreground: pick('--color-foreground', FALLBACK.foreground),
    muted: pick('--color-muted-foreground', FALLBACK.muted),
    border: pick('--color-border', FALLBACK.border),
  };
}

/**
 * Re-renders when the user changes light/dark mode or theme preset so Chart.js picks up new CSS vars.
 */
export function useChartThemeColors() {
  const { darkMode, lightThemeId, darkThemeId } = useSelector(selectThemeState);
  return useMemo(
    () => readChartThemeColors(),
    [darkMode, lightThemeId, darkThemeId],
  );
}