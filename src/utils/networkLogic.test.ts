import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasPermissionForRole,
  normalizeMcStatusResponse,
  sanitizeNavPath,
  sanitizeSafeUrl,
  slugify,
  sortAndFilterPlayers,
  validateAndSanitizeCustomCss,
  validateMinecraftUsername,
  validateServerHost,
} from './networkLogic';
import type { AdminRoleDefinition, PlayerProfile } from '../types/network';

test('validateAndSanitizeCustomCss accepts clean CSS and rejects dangerous constructs', () => {
  const ok = validateAndSanitizeCustomCss('.hero-title { letter-spacing: -0.03em; }');
  assert.equal(ok.valid, true);
  assert.equal(ok.errors.length, 0);

  const badImport = validateAndSanitizeCustomCss('@import url("https://evil.test/x.css");');
  assert.equal(badImport.valid, false);
  assert.equal(badImport.sanitized, '');

  const badEscape = validateAndSanitizeCustomCss('.x { content: "\\61 lert"; }');
  assert.equal(badEscape.valid, false);

  const badFontFace = validateAndSanitizeCustomCss('@font-face { font-family: X; }');
  assert.equal(badFontFace.valid, false);

  const badTag = validateAndSanitizeCustomCss('body {} </style><script>alert(1)</script>');
  assert.equal(badTag.valid, false);

  const badExpr = validateAndSanitizeCustomCss('div { width: expression(alert(1)); }');
  assert.equal(badExpr.valid, false);
});

test('sanitizeSafeUrl and sanitizeNavPath reject XSS and protocol-relative schemes', () => {
  assert.equal(sanitizeSafeUrl('https://discord.gg/stackcloud'), 'https://discord.gg/stackcloud');
  assert.equal(sanitizeSafeUrl('/src/assets/images/hero.jpg'), '/src/assets/images/hero.jpg');
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('  JaVaScRiPt:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('//evil.example/payload.js'), '');

  assert.equal(sanitizeNavPath('/modes/survival-smp'), '/modes/survival-smp');
  assert.equal(sanitizeNavPath('//evil.example'), '/');
  assert.equal(sanitizeNavPath('javascript:alert(1)'), '/');
});

test('validateMinecraftUsername enforces 3-16 alphanumeric/underscore characters', () => {
  assert.equal(validateMinecraftUsername('Notch'), true);
  assert.equal(validateMinecraftUsername('Stack_Cloud_01'), true);
  assert.equal(validateMinecraftUsername('ab'), false);
  assert.equal(validateMinecraftUsername('Invalid-Name!'), false);
});

test('validateServerHost accepts public domains/IPs and blocks SSRF/private/octal targets', () => {
  assert.equal(validateServerHost('play.stackcloud.net').valid, true);
  assert.equal(validateServerHost('1.1.1.1').valid, true);
  assert.equal(validateServerHost('localhost').valid, false);
  assert.equal(validateServerHost('127.0.0.1').valid, false);
  assert.equal(validateServerHost('0177.0.0.1').valid, false);
  assert.equal(validateServerHost('100.64.0.1').valid, false);
  assert.equal(validateServerHost('169.254.169.254').valid, false);
  assert.equal(validateServerHost('192.168.1.10').valid, false);
  assert.equal(validateServerHost('0x7f000001').valid, false);
  assert.equal(validateServerHost('http://play.stackcloud.net').valid, false);
});

test('sortAndFilterPlayers filters, sorts, and paginates deterministically', () => {
  const sample: PlayerProfile[] = [
    {
      id: '1',
      username: 'Alpha',
      uuid: 'u1',
      rank: 'MVP',
      firstJoined: '2026-01-01',
      playtimeHours: 120,
      kills: 40,
      deaths: 10,
      balance: 5000,
      wins: 12,
      level: 20,
      achievements: [],
      dataSource: 'demo',
      featured: true,
      publicVisible: true,
    },
    {
      id: '2',
      username: 'Bravo',
      uuid: 'u2',
      rank: 'Legend',
      firstJoined: '2026-01-02',
      playtimeHours: 340,
      kills: 180,
      deaths: 30,
      balance: 18000,
      wins: 55,
      level: 45,
      achievements: [],
      dataSource: 'demo',
      featured: false,
      publicVisible: true,
    },
    {
      id: '3',
      username: 'HiddenPlayer',
      uuid: 'u3',
      rank: 'VIP',
      firstJoined: '2026-01-03',
      playtimeHours: 999,
      kills: 999,
      deaths: 1,
      balance: 99999,
      wins: 99,
      level: 99,
      achievements: [],
      dataSource: 'demo',
      featured: false,
      publicVisible: false,
    },
  ];

  const res = sortAndFilterPlayers(sample, {
    sortBy: 'kills',
    sortDir: 'desc',
    query: '',
    dataSourceFilter: 'all',
    page: 1,
    pageSize: 10,
  });

  assert.equal(res.totalItems, 2);
  assert.equal(res.items[0].username, 'Bravo');
  assert.equal(res.items[1].username, 'Alpha');

  const searchRes = sortAndFilterPlayers(sample, {
    sortBy: 'playtimeHours',
    sortDir: 'desc',
    query: 'alp',
    dataSourceFilter: 'all',
    page: 1,
    pageSize: 10,
  });
  assert.equal(searchRes.totalItems, 1);
  assert.equal(searchRes.items[0].username, 'Alpha');
});

test('hasPermissionForRole enforces RBAC and bootstrapped super admin', () => {
  const roles: AdminRoleDefinition[] = [
    {
      id: 'content_manager',
      name: 'Content Manager',
      description: 'Manages news and events',
      permissions: ['view_dashboard', 'manage_announcements', 'manage_events'],
    },
  ];

  assert.equal(hasPermissionForRole('aquinanil79@gmail.com', 'Player', roles, 'manage_rbac'), true);
  assert.equal(hasPermissionForRole('user@example.com', 'Content Manager', roles, 'manage_announcements'), true);
  assert.equal(hasPermissionForRole('user@example.com', 'Content Manager', roles, 'manage_rbac'), false);
  assert.equal(hasPermissionForRole('user@example.com', 'Player', roles, 'view_dashboard'), false);
});

test('normalizeMcStatusResponse parses online and offline server responses accurately', () => {
  const online = normalizeMcStatusResponse(
    {
      online: true,
      players: { online: 42, max: 500 },
      version: { name_clean: 'Paper 1.21.4' },
      motd: { clean: 'STACK CLOUD Network' },
    },
    'java',
    'play.stackcloud.net',
    25565,
    28,
  );
  assert.equal(online.online, true);
  assert.equal(online.playersOnline, 42);
  assert.equal(online.playersMax, 500);
  assert.equal(online.version, 'Paper 1.21.4');

  const offline = normalizeMcStatusResponse({ online: false }, 'bedrock', 'play.stackcloud.net', 19132);
  assert.equal(offline.online, false);
  assert.equal(offline.playersOnline, null);
});

test('slugify formats mode slugs cleanly', () => {
  assert.equal(slugify('Survival SMP!'), 'survival-smp');
});
