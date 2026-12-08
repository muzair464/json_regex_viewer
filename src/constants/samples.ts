import type { RegexFlag, WorkspaceState } from '../types/playground';

export interface JsonSample {
  id: string;
  label: string;
  description: string;
  payload: string;
}

export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: RegexFlag[];
  sampleText: string;
  replacePattern?: string;
}

export const JSON_SAMPLES: JsonSample[] = [
  {
    id: 'api-response',
    label: 'API Response',
    description: 'Paginated REST API payload with nested metadata',
    payload: `{
  "status": "ok",
  "requestId": "req_9f82a1c4",
  "meta": {
    "page": 1,
    "perPage": 2,
    "total": 42,
    "cached": false
  },
  "data": [
    {
      "id": "usr_101",
      "name": "Ada Lovelace",
      "email": "ada@analytical.dev",
      "roles": ["admin", "maintainer"],
      "active": true
    },
    {
      "id": "usr_102",
      "name": "Grace Hopper",
      "email": "grace@compiler.org",
      "roles": ["developer"],
      "active": true
    }
  ]
}`,
  },
  {
    id: 'nested-config',
    label: 'Nested Config',
    description: 'Service configuration with feature flags and limits',
    payload: `{"service":{"name":"edge-gateway","region":"us-east-1","replicas":3},"tls":{"enabled":true,"minVersion":"TLSv1.3","alpn":["h2","http/1.1"]},"rateLimit":{"windowMs":60000,"maxRequests":1200,"burst":100},"features":{"streaming":true,"telemetry":{"sampleRate":0.25,"endpoint":null}}}`,
  },
  {
    id: 'log-records',
    label: 'Log Records',
    description: 'Structured application telemetry events',
    payload: `{
  "stream": "checkout-worker",
  "records": [
    {
      "timestamp": "2026-12-08T05:14:22.104Z",
      "level": "INFO",
      "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
      "durationMs": 18.4,
      "tags": { "env": "prod", "region": "iad" }
    },
    {
      "timestamp": "2026-12-08T05:14:23.892Z",
      "level": "WARN",
      "traceId": "00f067aa0ba902b7",
      "durationMs": 412.7,
      "retryCount": 2,
      "message": "Upstream payment gateway slow response"
    }
  ]
}`,
  },
];

export const REGEX_PRESETS: RegexPreset[] = [
  {
    id: 'email',
    label: 'Email',
    pattern: '(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
    flags: ['g'],
    sampleText: `Contact support@playground.dev or ada.lovelace@analytical.co.uk.
Invalid addresses: user@, @domain.com, plain-text.`,
    replacePattern: '$<user> [at] $<domain>',
  },
  {
    id: 'url',
    label: 'URL',
    pattern: '(https?)://([\\w.-]+)(?::(\\d+))?(/[^\\s?#]*)?(?:\\?([^\\s#]*))?',
    flags: ['g', 'i'],
    sampleText: `Docs: https://regex-playground.vercel.app:443/docs/guide?tab=regex
API: http://api.internal.local/v2/users
Mirror: https://github.com/example/repo`,
    replacePattern: '[$1] $2$4',
  },
  {
    id: 'ipv4',
    label: 'IPv4',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b',
    flags: ['g'],
    sampleText: `Allowed nodes: 192.168.1.1, 10.0.0.254, 172.16.254.1
Out of range: 256.100.50.25, 999.0.0.1`,
  },
  {
    id: 'iso-date',
    label: 'ISO Date',
    pattern: '(?<year>\\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\\d|3[01])(?:T(?<time>\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?)(?<tz>Z|[+-]\\d{2}:\\d{2})?)?',
    flags: ['g'],
    sampleText: `Deployed: 2026-12-08T10:52:47.120Z
Scheduled: 2026-01-15
Invalid month: 2026-13-01`,
    replacePattern: '$<day>/$<month>/$<year>',
  },
  {
    id: 'hex-color',
    label: 'Hex Color',
    pattern: '#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\\b',
    flags: ['g'],
    sampleText: `Theme tokens:
--bg: #090d16;
--accent: #38bdf8;
--white: #fff;
--alpha: #0ea5e980;
Invalid: #12, #zzzzzz`,
  },
  {
    id: 'json-kv',
    label: 'JSON Key-Value',
    pattern: '"(?<key>[^"\\\\]*(?:\\\\.[^"\\\\]*)*)"\\s*:\\s*(?<value>"[^"]*"|\\d+(?:\\.\\d+)?|true|false|null)',
    flags: ['g'],
    sampleText: `{
  "service": "playground",
  "version": 2.4,
  "enabled": true,
  "fallback": null
}`,
    replacePattern: '$<key> = $<value>',
  },
];

export const DEFAULT_WORKSPACE_STATE: WorkspaceState = {
  version: 1,
  activeMode: 'json',
  json: {
    input: JSON_SAMPLES[0].payload,
    indent: '2',
    sortKeys: false,
    outputView: 'tree',
  },
  regex: {
    pattern: REGEX_PRESETS[0].pattern,
    flags: ['g'],
    testText: REGEX_PRESETS[0].sampleText,
    replaceEnabled: false,
    replacePattern: REGEX_PRESETS[0].replacePattern ?? '',
  },
};

export const ALL_REGEX_FLAGS: Array<{
  flag: RegexFlag;
  label: string;
  description: string;
}> = [
  { flag: 'g', label: 'global', description: 'Find all matches rather than stopping after the first' },
  { flag: 'i', label: 'insensitive', description: 'Case-insensitive matching' },
  { flag: 'm', label: 'multiline', description: '^ and $ match start/end of each line' },
  { flag: 's', label: 'dotAll', description: 'Dot (.) matches newline characters' },
  { flag: 'u', label: 'unicode', description: 'Full Unicode matching and surrogate pairs' },
];
