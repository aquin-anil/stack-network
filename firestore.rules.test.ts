import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('Firestore rules include mandatory default-deny safety net', () => {
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Firestore rules enforce email_verified == true and bootstrapped admin email', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /aquinanil79@gmail\.com/);
});

test('Firestore rules isolate PII in usersPrivate and lock down self-escalation', () => {
  assert.match(rules, /match \/usersPrivate\/\{uid\}/);
  assert.match(rules, /incoming\(\)\.websiteRole == 'Player'/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['displayName', 'minecraftUsername', 'minecraftUuid', 'profileVisible', 'updatedAt'\]\)/);
});

test('Firestore rules enforce immutable auditLogs and terminal ticket locking', () => {
  assert.match(rules, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rules, /existing\(\)\.status != 'Closed'/);
});

test('Firestore rules enforce path ID validation and strict server timestamps', () => {
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /request\.time/);
});
