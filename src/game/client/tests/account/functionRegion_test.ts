import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOSTED_GAME_FUNCTION_REGION, resolveGameFunctionRegion,
} from '../../../../utils/supabase/functionRegion';

const baseUrl = 'https://example.supabase.co/functions/v1/make-server-825e19ab';

describe('game function region resolution', () => {
  it.each([
    [undefined, 'us-east-1'], ['', 'us-east-1'], ['   ', 'us-east-1'],
    ['us-east-1', 'us-east-1'], ['eu-west-2', 'eu-west-2'], [' EU-WEST-2 ', 'eu-west-2'],
    ['NONE', null], ['none', null], [' NoNe ', null],
    ['us east', null], ['x', null], ['us-east-1; drop', null], ['none-other', null],
  ])('resolves hosted setting %j to %j', (configured, expected) => {
    expect(resolveGameFunctionRegion({ baseUrl, configured })).toBe(expected);
  });

  it('keeps the hosted default in one named constant', () => {
    expect(DEFAULT_HOSTED_GAME_FUNCTION_REGION).toBe('us-east-1');
    expect(resolveGameFunctionRegion({ baseUrl })).toBe(DEFAULT_HOSTED_GAME_FUNCTION_REGION);
  });

  it.each([
    'http://localhost:8000', 'http://127.0.0.1:8000', 'http://127.0.0.1:54321',
    'http://127.42.0.5:8000', 'http://[::1]:8000', 'http://0.0.0.0:8000',
    'http://192.168.1.10:8000', 'http://10.0.0.5:8000', 'https://example.com',
    'https://supabase.co', 'https://example.supabase.co.evil.test',
    'https://example-supabase.co', 'not a URL', '/functions/v1/make-server-825e19ab',
  ])('never pins non-hosted target %s', (host) => {
    for (const configured of [undefined, '', 'us-east-1', 'eu-west-2', 'NONE', 'us east']) {
      expect(resolveGameFunctionRegion({
        baseUrl: `${host}/functions/v1/make-server-825e19ab`, configured,
      })).toBeNull();
    }
  });

  it('uses the parsed hostname for case, port and credential handling', () => {
    expect(resolveGameFunctionRegion({
      baseUrl: 'https://EXAMPLE.SUPABASE.CO:443/functions/v1/game',
    })).toBe('us-east-1');
    expect(resolveGameFunctionRegion({
      baseUrl: 'https://example.supabase.co@elsewhere.test/functions/v1/game',
    })).toBeNull();
  });
});
