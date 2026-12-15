import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const HOSTED_BASE = 'https://example.supabase.co/functions/v1/make-server-825e19ab';
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let response: Response;

async function loadAdapter({ baseUrl = HOSTED_BASE, region = '', dev = false }: {
  baseUrl?: string; region?: string; dev?: boolean;
} = {}) {
  vi.resetModules();
  vi.stubEnv('VITE_GAME_FUNCTION_BASE_URL', baseUrl);
  vi.stubEnv('VITE_GAME_FUNCTION_REGION', region);
  vi.stubEnv('DEV', dev);
  const runtime = await import('../../../../utils/supabase/runtimeConfig');
  const { gameFunctionFetch } = await import('../../../../utils/supabase/gameFunctionFetch');
  return { ...runtime, gameFunctionFetch };
}

beforeEach(() => {
  response = new Response('ok');
  fetchMock = vi.fn<typeof fetch>(async () => response);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('game function fetch adapter', () => {
  it.each(['', '/', '/intent', '/game-state/game?viewer=player', '?check=1', '#fragment'])(
    'pins the base or descendant %s without rewriting its URL', async (suffix) => {
      const { gameFunctionFetch } = await loadAdapter();
      const input = `${HOSTED_BASE}${suffix}`;
      expect(await gameFunctionFetch(input)).toBe(response);
      expect(fetchMock.mock.calls[0][0]).toBe(input);
      expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('x-region')).toBe('us-east-1');
      expect(fetchMock).toHaveBeenCalledOnce();
    },
  );

  it.each(['URL', 'Request'] as const)('pins a %s input and keeps its identity', async (form) => {
    const { gameFunctionFetch } = await loadAdapter();
    const input = form === 'URL' ? new URL(`${HOSTED_BASE}/health`)
      : new Request(`${HOSTED_BASE}/intent`, {
        method: 'POST', body: 'request-body', headers: { 'X-Session-Token': 'synthetic-session' },
        credentials: 'include',
      });
    await gameFunctionFetch(input);
    expect(fetchMock.mock.calls[0][0]).toBe(input);
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get('x-region')).toBe('us-east-1');
    if (input instanceof Request) {
      expect(headers.get('X-Session-Token')).toBe('synthetic-session');
      expect(input.headers.has('x-region')).toBe(false);
      expect(input.bodyUsed).toBe(false);
      expect(input.method).toBe('POST');
      expect(input.credentials).toBe('include');
      expect(await input.text()).toBe('request-body');
    }
  });

  it.each([
    'https://elsewhere.test/functions/v1/make-server-825e19ab/intent',
    'https://other.supabase.co/functions/v1/make-server-825e19ab/intent',
    `${HOSTED_BASE}X/intent`, `${HOSTED_BASE}-other`,
    `${HOSTED_BASE}/../another-function/intent`,
    'https://example.supabase.co/functions/v1/another-function/intent',
    'https://example.supabase.co.evil.test/functions/v1/make-server-825e19ab/intent',
    'https://challenges.cloudflare.com/turnstile/v0/api.js',
    'http://example.supabase.co/functions/v1/make-server-825e19ab/intent',
    'https://example.supabase.co:444/functions/v1/make-server-825e19ab/intent',
    '/intent', 'not a URL',
  ])('passes unrelated input %s through unchanged', async (input) => {
    const { gameFunctionFetch } = await loadAdapter();
    const init = { headers: new Headers({ 'X-Test': 'unchanged' }) };
    await gameFunctionFetch(input, init);
    expect(fetchMock.mock.calls[0]).toEqual([input, init]);
    expect(fetchMock.mock.calls[0][1]).toBe(init);
    expect(init.headers.has('x-region')).toBe(false);
  });

  it('passes unrelated URL and Request objects through unchanged with no init', async () => {
    const { gameFunctionFetch } = await loadAdapter();
    for (const input of [new URL('https://elsewhere.test/'), new Request('https://elsewhere.test/')]) {
      await gameFunctionFetch(input);
      expect(fetchMock.mock.lastCall).toEqual([input, undefined]);
      expect(fetchMock.mock.lastCall?.[0]).toBe(input);
    }
  });

  it.each(['none', 'invalid region'])('passes matching requests through for setting %s', async (region) => {
    const { gameFunctionFetch, gameFunctionRegion } = await loadAdapter({ region });
    const init = { method: 'POST', headers: { 'X-Test': 'kept' }, body: 'body' };
    await gameFunctionFetch(`${HOSTED_BASE}/intent`, init);
    expect(gameFunctionRegion).toBeNull();
    expect(fetchMock.mock.calls[0][1]).toBe(init);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`${HOSTED_BASE}/intent`, init);
  });

  it.each(['http://localhost:8000', 'http://127.0.0.1:54321', 'http://[::1]:8000', 'http://192.168.1.10:8000'])(
    'never adds a header to configured local target %s', async (host) => {
      const baseUrl = `${host}/functions/v1/make-server-825e19ab`;
      const { gameFunctionFetch } = await loadAdapter({ baseUrl, region: 'us-east-1' });
      const init = { headers: new Headers({ 'X-Test': 'kept' }) };
      await gameFunctionFetch(`${baseUrl}/session/start`, init);
      expect(fetchMock.mock.calls[0][1]).toBe(init);
      expect(init.headers.has('x-region')).toBe(false);
    },
  );

  it.each(['record', 'array', 'Headers'] as const)('copies %s headers and preserves every option', async (form) => {
    const { gameFunctionFetch } = await loadAdapter();
    const record = {
      Authorization: 'Bearer synthetic-anon', apikey: 'synthetic-anon',
      'X-Session-Token': 'synthetic-session', 'X-Account-Token': 'synthetic-account',
      'Content-Type': 'application/json', 'X-Region': 'eu-west-2',
    };
    const headers: HeadersInit = form === 'record' ? record
      : form === 'array' ? Object.entries(record) : new Headers(record);
    const originalEntries = [...new Headers(headers).entries()];
    const controller = new AbortController();
    const init: RequestInit = Object.freeze({
      method: 'POST', headers, body: '{"intent":"synthetic"}', signal: controller.signal,
      credentials: 'include', cache: 'no-store', redirect: 'error', mode: 'cors',
      keepalive: true, referrerPolicy: 'no-referrer', integrity: 'synthetic-integrity',
    });
    await gameFunctionFetch(`${HOSTED_BASE}/intent`, init);
    const forwarded = fetchMock.mock.calls[0][1]!;
    expect(forwarded).not.toBe(init);
    expect(forwarded.headers).not.toBe(headers);
    expect({ ...forwarded, headers }).toEqual(init);
    expect(forwarded.body).toBe(init.body);
    expect(forwarded.signal).toBe(controller.signal);
    expect([...new Headers(headers).entries()]).toEqual(originalEntries);
    const actual = new Headers(forwarded.headers);
    const expected = new Headers(headers);
    expected.set('x-region', 'us-east-1');
    expect([...actual.entries()]).toEqual([...expected.entries()]);
  });

  it('uses explicit init headers instead of merging the Request headers', async () => {
    const { gameFunctionFetch } = await loadAdapter();
    const input = new Request(`${HOSTED_BASE}/intent`, { headers: { 'X-Request-Only': 'original' } });
    const headers = new Headers({ 'X-Init-Only': 'override' });
    await gameFunctionFetch(input, { headers });
    const actual = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(actual.get('X-Init-Only')).toBe('override');
    expect(actual.has('X-Request-Only')).toBe(false);
    expect(actual.get('x-region')).toBe('us-east-1');
    expect(input.headers.get('X-Request-Only')).toBe('original');
    expect(headers.has('x-region')).toBe(false);
  });

  it('inherits Request headers when init.headers is undefined', async () => {
    const { gameFunctionFetch } = await loadAdapter();
    const input = new Request(`${HOSTED_BASE}/health`, { headers: { 'X-Request-Only': 'original' } });
    await gameFunctionFetch(input, { headers: undefined, cache: 'no-store' });
    const init = fetchMock.mock.calls[0][1]!;
    expect(new Headers(init.headers).get('X-Request-Only')).toBe('original');
    expect(init.cache).toBe('no-store');
  });

  it('normalizes only for matching and uses the configured override', async () => {
    const { gameFunctionFetch, gameFunctionBaseUrl } = await loadAdapter({
      baseUrl: `  ${HOSTED_BASE.replace('example', 'EXAMPLE')}/  `, region: ' EU-WEST-2 ',
    });
    expect(gameFunctionBaseUrl.endsWith('/')).toBe(false);
    await gameFunctionFetch(`${HOSTED_BASE}/health?check=1`);
    expect(fetchMock.mock.calls[0][0]).toBe(`${HOSTED_BASE}/health?check=1`);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('x-region')).toBe('eu-west-2');
  });

  it('looks up global fetch at call time even when the adapter reference is retained', async () => {
    const { gameFunctionFetch } = await loadAdapter();
    await gameFunctionFetch(`${HOSTED_BASE}/health`);
    const replacementResponse = new Response('replacement');
    const replacement = vi.fn<typeof fetch>(async () => replacementResponse);
    vi.stubGlobal('fetch', replacement);
    expect(await gameFunctionFetch(`${HOSTED_BASE}/health`)).toBe(replacementResponse);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(replacement).toHaveBeenCalledOnce();
  });

  it('propagates a failed fetch without retrying', async () => {
    const { gameFunctionFetch } = await loadAdapter();
    const failure = new TypeError('synthetic network failure');
    fetchMock.mockRejectedValueOnce(failure);
    await expect(gameFunctionFetch(`${HOSTED_BASE}/intent`)).rejects.toBe(failure);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('game function runtime region configuration', () => {
  it('defaults to the deployed hosted URL when no base or region is configured', async () => {
    const { gameFunctionBaseUrl, gameFunctionRegion } = await loadAdapter();
    vi.resetModules();
    vi.stubEnv('VITE_GAME_FUNCTION_BASE_URL', undefined);
    vi.stubEnv('VITE_GAME_FUNCTION_REGION', undefined);
    const runtime = await import('../../../../utils/supabase/runtimeConfig');
    expect(new URL(runtime.gameFunctionBaseUrl).hostname.endsWith('.supabase.co')).toBe(true);
    expect(runtime.gameFunctionRegion).toBe('us-east-1');
    expect(gameFunctionBaseUrl).toBe(HOSTED_BASE);
    expect(gameFunctionRegion).toBe('us-east-1');
  });

  it('warns once per module initialization for invalid hosted DEV configuration', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { gameFunctionFetch } = await loadAdapter({ region: 'us east', dev: true });
    await gameFunctionFetch(`${HOSTED_BASE}/health`);
    await gameFunctionFetch(`${HOSTED_BASE}/health`);
    await import('../../../../utils/supabase/runtimeConfig');
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      'Invalid VITE_GAME_FUNCTION_REGION; game function requests are unpinned.',
    );
  });

  it.each([
    { region: 'invalid region', dev: false },
    { region: 'NONE', dev: true }, { region: '', dev: true },
    { baseUrl: 'http://localhost:8000', region: 'invalid region', dev: true },
    { baseUrl: 'not a URL', region: 'invalid region', dev: true },
  ])('does not warn for %j', async (config) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await loadAdapter(config);
    expect(warn).not.toHaveBeenCalled();
  });
});
