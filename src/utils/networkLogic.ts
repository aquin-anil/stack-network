import type {
  AdminRoleDefinition,
  PermissionKey,
  PlayerProfile,
  ServerStatusResult,
  WebsiteRole,
} from '../types/network.ts';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'aquinanil79@gmail.com';

export type LeaderboardMetric = 'playtimeHours' | 'kills' | 'balance' | 'wins' | 'level';

export interface CssValidationResult {
  valid: boolean;
  sanitized: string;
  errors: string[];
}

/**
 * Validates and sanitizes admin-supplied custom CSS to prevent script injection,
 * CSS escape obfuscation, external resource exfiltration, and legacy expression vectors.
 */
export function validateAndSanitizeCustomCss(css: string): CssValidationResult {
  const errors: string[] = [];
  const trimmed = (css ?? '').trim();

  if (trimmed.length > 12000) {
    errors.push('Custom CSS exceeds maximum length of 12,000 characters.');
  }

  const forbiddenPatterns: Array<{ pattern: RegExp; reason: string }> = [
    { pattern: /<\/?style/i, reason: 'HTML <style> tags are not allowed inside Custom CSS.' },
    { pattern: /\\/, reason: 'Backslash escape sequences are blocked in Custom CSS.' },
    { pattern: /@import\b/i, reason: '@import rules are blocked for security.' },
    { pattern: /@font-face\b/i, reason: '@font-face rules are blocked in Custom CSS.' },
    { pattern: /@charset\b|@namespace\b/i, reason: 'External CSS at-rules are blocked.' },
    { pattern: /expression\s*\(/i, reason: 'Legacy CSS expression() calls are blocked.' },
    { pattern: /javascript\s*:/i, reason: 'javascript: URLs are not permitted.' },
    { pattern: /vbscript\s*:/i, reason: 'vbscript: URLs are not permitted.' },
    { pattern: /behavior\s*:/i, reason: 'CSS behavior directives are blocked.' },
    { pattern: /-moz-binding\s*:/i, reason: '-moz-binding directives are blocked.' },
    { pattern: /-o-link\b/i, reason: '-o-link directives are blocked.' },
    { pattern: /url\s*\(/i, reason: 'External or inline url() references in Custom CSS are blocked.' },
  ];

  for (const rule of forbiddenPatterns) {
    if (rule.pattern.test(trimmed)) {
      errors.push(rule.reason);
    }
  }

  let sanitized = trimmed;
  if (errors.length > 0) {
    sanitized = '';
  }

  return {
    valid: errors.length === 0,
    sanitized,
    errors,
  };
}

/**
 * Sanitizes external or local asset/navigation URLs so only safe relative paths
 * (/...) or http(s) URLs are rendered into href/src attributes.
 */
export function sanitizeSafeUrl(
  rawUrl: string | null | undefined,
  options: { allowRelative?: boolean; allowHttp?: boolean } = {},
): string {
  const { allowRelative = true, allowHttp = true } = options;
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';

  // Reject control characters and whitespace-obfuscated schemes
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return '';
  }

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (allowHttp && parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Normalizes an internal navigation path to a safe single-origin route.
 */
export function sanitizeNavPath(rawPath: string | null | undefined): string {
  const trimmed = (rawPath ?? '').trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/';
  }
  return trimmed.slice(0, 120);
}

export function validateMinecraftUsername(username: string): boolean {
  return /^[a-zA-Z0-9_]{3,16}$/.test((username ?? '').trim());
}

/**
 * Validates a server hostname or public IPv4 address while rejecting private/loopback/
 * CGNAT/reserved ranges, octal IP bypasses, IPv6 literals, and URL schemes to prevent SSRF.
 */
export function validateServerHost(host: string): { valid: boolean; reason?: string } {
  const clean = (host ?? '').trim().toLowerCase();
  if (!clean || clean.length > 120) {
    return { valid: false, reason: 'Server host must be between 1 and 120 characters.' };
  }
  if (
    /^https?:\/\//i.test(clean) ||
    clean.includes('/') ||
    clean.includes('?') ||
    clean.includes('#') ||
    clean.includes('@') ||
    clean.includes(':') ||
    clean.includes('\\')
  ) {
    return { valid: false, reason: 'Enter a domain or IPv4 address without schemes, ports, paths, or credentials.' };
  }
  if (
    clean === 'localhost' ||
    clean.endsWith('.localhost') ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.arpa')
  ) {
    return { valid: false, reason: 'Local or internal hostnames are not permitted.' };
  }

  const ipv4Match = clean.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4Match) {
    const rawOctets = ipv4Match.slice(1);
    if (rawOctets.some((o) => o.length > 1 && o.startsWith('0'))) {
      return { valid: false, reason: 'Leading zeros in IPv4 octets are not permitted.' };
    }
    const octets = rawOctets.map(Number);
    if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return { valid: false, reason: 'Invalid IPv4 address.' };
    }
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    ) {
      return { valid: false, reason: 'Private, reserved, or link-local IP addresses are not permitted.' };
    }
    return { valid: true };
  }

  // Reject numeric/hex IP encodings (single-token or dotted hex like 0x7f.0.0.1)
  if (/^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+))*$/i.test(clean)) {
    return { valid: false, reason: 'Encoded numeric or hex IP addresses are not permitted.' };
  }

  if (
    !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,63}$/.test(clean)
  ) {
    return { valid: false, reason: 'Enter a valid public domain name or IPv4 address.' };
  }

  return { valid: true };
}

export function slugify(input: string): string {
  return (input ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export interface LeaderboardFilterOptions {
  sortBy: LeaderboardMetric;
  sortDir: 'asc' | 'desc';
  query: string;
  dataSourceFilter: 'all' | 'demo' | 'server_api';
  page: number;
  pageSize: number;
}

export interface LeaderboardQueryResult {
  items: PlayerProfile[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
}

export function sortAndFilterPlayers(
  players: PlayerProfile[],
  options: LeaderboardFilterOptions,
): LeaderboardQueryResult {
  const q = options.query.trim().toLowerCase();

  const filtered = players.filter((p) => {
    if (!p.publicVisible) return false;
    if (options.dataSourceFilter !== 'all' && p.dataSource !== options.dataSourceFilter) {
      return false;
    }
    if (q && !p.username.toLowerCase().includes(q) && !p.rank.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const valA = a[options.sortBy];
    const valB = b[options.sortBy];
    const diff = valA - valB;
    if (diff !== 0) {
      return options.sortDir === 'asc' ? diff : -diff;
    }
    return a.username.localeCompare(b.username);
  });

  const safePageSize = Math.max(1, Math.min(100, options.pageSize));
  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.max(1, Math.min(options.page, totalPages));
  const start = (currentPage - 1) * safePageSize;

  return {
    items: sorted.slice(start, start + safePageSize),
    totalItems,
    totalPages,
    currentPage,
  };
}

export function hasPermissionForRole(
  userEmail: string | null | undefined,
  userRole: WebsiteRole | null | undefined,
  roles: AdminRoleDefinition[],
  requiredPermission: PermissionKey,
): boolean {
  if (userEmail && userEmail.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  if (!userRole || userRole === 'Player') {
    return false;
  }
  if (userRole === 'Super Admin') {
    return true;
  }
  const roleDef = roles.find((r) => r.name === userRole);
  if (!roleDef) {
    return false;
  }
  return roleDef.permissions.includes(requiredPermission);
}

export function normalizeMcStatusResponse(
  raw: Record<string, unknown> | null | undefined,
  edition: 'java' | 'bedrock',
  host: string,
  port?: number,
  latencyMs?: number | null,
): ServerStatusResult {
  const checkedAt = new Date().toISOString();
  if (!raw || raw.online !== true) {
    return {
      online: false,
      edition,
      host,
      port,
      playersOnline: null,
      playersMax: null,
      version: null,
      motd: null,
      latencyMs: latencyMs ?? null,
      checkedAt,
      source: 'mcstatus.io',
    };
  }

  const playersObj = (raw.players ?? {}) as Record<string, unknown>;
  const versionObj = (raw.version ?? {}) as Record<string, unknown>;
  const motdObj = (raw.motd ?? {}) as Record<string, unknown>;

  const playersOnline = typeof playersObj.online === 'number' ? playersObj.online : null;
  const playersMax = typeof playersObj.max === 'number' ? playersObj.max : null;
  const versionName =
    typeof versionObj.name_clean === 'string'
      ? versionObj.name_clean
      : typeof versionObj.name === 'string'
        ? versionObj.name
        : null;
  const motdClean = typeof motdObj.clean === 'string' ? motdObj.clean : null;

  return {
    online: true,
    edition,
    host,
    port,
    playersOnline,
    playersMax,
    version: versionName,
    motd: motdClean,
    latencyMs: latencyMs ?? null,
    checkedAt,
    source: 'mcstatus.io',
  };
}
