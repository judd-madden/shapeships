import { useSyncExternalStore } from 'react';

/**
 * stacked: phones and portrait tablets, 2x2
 * row: smaller desktops, all four in one row
 * large: 2x2, for windows with room for two rows
 */
export type WelcomeLayout = 'stacked' | 'row' | 'large';

export const WELCOME_ROW_QUERY = '(min-width: 1024px)';
export const WELCOME_LARGE_QUERY = '(min-width: 1600px) and (min-height: 900px)';

function readLayout(): WelcomeLayout {
  if (window.matchMedia(WELCOME_LARGE_QUERY).matches) return 'large';
  return window.matchMedia(WELCOME_ROW_QUERY).matches ? 'row' : 'stacked';
}

function subscribe(onChange: () => void) {
  const queries = [WELCOME_ROW_QUERY, WELCOME_LARGE_QUERY].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener('change', onChange));
  return () => queries.forEach((query) => query.removeEventListener('change', onChange));
}

export function useWelcomeLayout(): WelcomeLayout {
  return useSyncExternalStore(subscribe, readLayout, () => 'stacked');
}
