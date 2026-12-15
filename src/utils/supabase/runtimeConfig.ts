import { projectId } from './info';
import { resolveGameFunctionRegion } from './functionRegion';

const deployedGameFunctionBaseUrl =
  `https://${projectId}.supabase.co/functions/v1/make-server-825e19ab`;

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

const configuredGameFunctionBaseUrl =
  import.meta.env.VITE_GAME_FUNCTION_BASE_URL?.trim();

export const gameFunctionBaseUrl = normalizeBaseUrl(
  configuredGameFunctionBaseUrl || deployedGameFunctionBaseUrl
);

const configuredGameFunctionRegion = import.meta.env.VITE_GAME_FUNCTION_REGION?.trim();

export const gameFunctionRegion = resolveGameFunctionRegion({
  baseUrl: gameFunctionBaseUrl,
  configured: configuredGameFunctionRegion,
});

if (import.meta.env.DEV && configuredGameFunctionRegion
  && configuredGameFunctionRegion.toLowerCase() !== 'none' && gameFunctionRegion === null
  && resolveGameFunctionRegion({ baseUrl: gameFunctionBaseUrl }) !== null) {
  console.warn('Invalid VITE_GAME_FUNCTION_REGION; game function requests are unpinned.');
}
