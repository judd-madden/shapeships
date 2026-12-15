// The database is in Ohio (us-east-2), which is not pinnable. This is the nearest pinnable region.
export const DEFAULT_HOSTED_GAME_FUNCTION_REGION = 'us-east-1';

export function resolveGameFunctionRegion({ baseUrl, configured }: {
  baseUrl: string;
  configured?: string;
}): string | null {
  try {
    if (!new URL(baseUrl).hostname.endsWith('.supabase.co')) return null;
  } catch {
    return null;
  }

  const region = configured?.trim().toLowerCase();
  if (!region) return DEFAULT_HOSTED_GAME_FUNCTION_REGION;
  if (region === 'none') return null;
  return /^[a-z]{2}-[a-z]+-\d+$/.test(region) ? region : null;
}
