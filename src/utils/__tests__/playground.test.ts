import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKSPACE_STATE } from '../../constants/samples';
import {
  formatJsonPath,
  sortJsonKeys,
  validateAndFormatJson,
} from '../json';
import { executeRegexSync } from '../regex';
import {
  decodeTokenToWorkspace,
  encodeWorkspaceToToken,
  sanitizeWorkspaceState,
} from '../urlState';

describe('JSON utilities', () => {
  it('validates, sorts keys recursively, and formats with requested indent', () => {
    const raw = '{"z":1,"a":{"d":4,"b":[2,1]}}';
    const res = validateAndFormatJson(raw, '2', true);

    expect(res.valid).toBe(true);
    expect(res.formatted).toBe('{\n  "a": {\n    "b": [\n      2,\n      1\n    ],\n    "d": 4\n  },\n  "z": 1\n}');
    expect(res.stats?.keys).toBe(4);
    expect(res.stats?.depth).toBe(3);
  });

  it('minifies valid JSON when indent is min', () => {
    const raw = '{\n  "hello": "world",\n  "count": 2\n}';
    const res = validateAndFormatJson(raw, 'min', false);
    expect(res.valid).toBe(true);
    expect(res.formatted).toBe('{"hello":"world","count":2}');
  });

  it('reports line/column and error message for malformed JSON', () => {
    const raw = '{\n  "name": "ada",\n  "broken": \n}';
    const res = validateAndFormatJson(raw, '2', false);
    expect(res.valid).toBe(false);
    expect(res.errorMessage).toBeTruthy();
    expect(res.errorLine).toBeGreaterThanOrEqual(3);
  });

  it('formats JSONPath cleanly for standard and special keys', () => {
    expect(formatJsonPath(['data', 0, 'email'])).toBe('$.data[0].email');
    expect(formatJsonPath(['meta', 'content-type'])).toBe('$.meta["content-type"]');
  });

  it('preserves array order when sorting keys', () => {
    const sorted = sortJsonKeys([{ b: 1, a: 2 }, { d: 3, c: 4 }]);
    expect(JSON.stringify(sorted)).toBe('[{"a":2,"b":1},{"c":4,"d":3}]');
  });
});

describe('Regex utilities', () => {
  it('extracts matches, capture groups, and indices', () => {
    const res = executeRegexSync({
      pattern: '(?<user>[a-z]+)@([a-z]+\\.dev)',
      flags: ['g'],
      testText: 'Ping ada@test.dev and bob@app.dev',
      replaceEnabled: true,
      replacePattern: '$<user> -> $2',
    });

    expect(res.valid).toBe(true);
    expect(res.timedOut).toBe(false);
    expect(res.matches).toHaveLength(2);
    expect(res.matches[0].value).toBe('ada@test.dev');
    expect(res.matches[0].groups[0]).toMatchObject({
      index: 1,
      name: 'user',
      value: 'ada',
    });
    expect(res.matches[0].groups[1]).toMatchObject({
      index: 2,
      value: 'test.dev',
    });
    expect(res.replacedText).toBe('Ping ada -> test.dev and bob -> app.dev');
  });

  it('handles zero-length matches without infinite loops', () => {
    const res = executeRegexSync({
      pattern: 'a*',
      flags: ['g'],
      testText: 'aba',
      replaceEnabled: false,
      replacePattern: '',
    });

    expect(res.valid).toBe(true);
    expect(res.matches.length).toBeGreaterThan(0);
    expect(res.matches.length).toBeLessThan(10);
  });

  it('returns invalid state gracefully for malformed regex syntax', () => {
    const res = executeRegexSync({
      pattern: '([unclosed',
      flags: ['g'],
      testText: 'abc',
      replaceEnabled: false,
      replacePattern: '',
    });

    expect(res.valid).toBe(false);
    expect(res.error).toBeTruthy();
    expect(res.matches).toEqual([]);
  });
});

describe('URL state serialization', () => {
  it('round-trips workspace state through compressed URL token', () => {
    const custom = {
      ...DEFAULT_WORKSPACE_STATE,
      activeMode: 'regex' as const,
      regex: {
        ...DEFAULT_WORKSPACE_STATE.regex,
        pattern: 'foo(\\d+)',
        testText: 'foo123 bar foo456',
      },
    };

    const { token, tooLarge } = encodeWorkspaceToToken(custom);
    expect(tooLarge).toBe(false);

    const decoded = decodeTokenToWorkspace(token);
    expect(decoded).toEqual(custom);
  });

  it('returns null safely for malformed tokens and sanitizes partial objects', () => {
    expect(decodeTokenToWorkspace('%%%invalid_lz_token%%%')).toBeNull();
    const sanitized = sanitizeWorkspaceState({ activeMode: 'unknown', json: { indent: '99' } });
    expect(sanitized?.activeMode).toBe('json');
    expect(sanitized?.json.indent).toBe('2');
  });
});
