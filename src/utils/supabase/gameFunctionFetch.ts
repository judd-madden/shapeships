import { gameFunctionBaseUrl, gameFunctionRegion } from './runtimeConfig';

function matchesGameFunctionUrl(input: RequestInfo | URL): boolean {
  try {
    const url = new URL(input instanceof Request ? input.url : input);
    const base = new URL(gameFunctionBaseUrl);
    const basePath = base.pathname.replace(/\/+$/, '');
    return url.origin === base.origin
      && (url.pathname === basePath || url.pathname.startsWith(`${basePath}/`));
  } catch {
    return false;
  }
}

export const gameFunctionFetch: typeof fetch = (input, init) => {
  if (gameFunctionRegion === null || !matchesGameFunctionUrl(input)) {
    return globalThis.fetch(input, init);
  }

  const headers = new Headers(init?.headers !== undefined
    ? init.headers
    : input instanceof Request ? input.headers : undefined);
  headers.set('x-region', gameFunctionRegion);
  return globalThis.fetch(input, { ...init, headers });
};
