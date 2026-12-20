import { createContext, useCallback, useContext } from 'react';
import { flushSync } from 'react-dom';
import { useDispatch } from 'react-redux';
import { selectThemePreset } from '../redux/themeSlice.js';

const ThemeTransitionContext = createContext(null);

function prefersReducedMotion() {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function';
}

export function ThemeTransitionProvider({ children }) {
  const dispatch = useDispatch();

  const playThemeTransition = useCallback(
    ({ mode, presetId, x, y }) => {
      const commit = () => {
        flushSync(() => {
          dispatch(selectThemePreset({ mode, presetId }));
        });
      };

      if (prefersReducedMotion() || !supportsViewTransitions()) {
        commit();
        return;
      }

      const root = document.documentElement;
      const safeX = Number.isFinite(x) ? x : window.innerWidth / 2;
      const safeY = Number.isFinite(y) ? y : window.innerHeight / 2;
      root.style.setProperty('--theme-reveal-x', `${safeX}px`);
      root.style.setProperty('--theme-reveal-y', `${safeY}px`);

      document.startViewTransition(() => {
        commit();
      });
    },
    [dispatch],
  );

  return (
    <ThemeTransitionContext.Provider value={{ playThemeTransition }}>
      {children}
    </ThemeTransitionContext.Provider>
  );
}

export function useThemeTransition() {
  const ctx = useContext(ThemeTransitionContext);
  if (!ctx) {
    throw new Error('useThemeTransition must be used within ThemeTransitionProvider');
  }
  return ctx;
}