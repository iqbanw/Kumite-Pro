import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('match /{document=**}'));
  assert.ok(rulesText.includes('allow read, write: if false;'));
});

test('every collection in firebase-blueprint.json has an explicit match block in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const colPath of paths) {
    const normalized = colPath.replace(/^\//, '');
    const segments = normalized.split('/');
    // Handle both top-level /collection/{id} and nested subcollections /parent/{pid}/child/{cid}
    const leafSegment =
      segments.length >= 2 ? `${segments[segments.length - 2]}/${segments[segments.length - 1]}` : normalized;
    assert.ok(
      rulesText.includes(`match /${normalized}`) || rulesText.includes(`match /${leafSegment}`),
      `Missing match block for ${colPath}`
    );
  }
});

test('Dirty Dozen guards: identity integrity, email_verified, hasOnly, server timestamps, terminal state lock, Master Gate, and PII isolation', () => {
  // 1. Shadow field guard (hasAll + hasOnly)
  assert.ok(rulesText.includes('data.keys().hasAll('));
  assert.ok(rulesText.includes('data.keys().hasOnly('));
  // 2. Email verification guard against spoofing
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  // 3. Identity spoofing guard
  assert.ok(rulesText.includes('incoming().createdBy == request.auth.uid'));
  // 4. ID poisoning guard
  assert.ok(rulesText.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  // 5. Server timestamp integrity
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  // 6. Array size bounds & string size limits
  assert.ok(rulesText.includes('isValidStringList(data.weightClasses, 12)'));
  assert.ok(rulesText.includes('isValidStringList(data.athletes, 20)'));
  // 7. Update wrapped with validation helper + action-based affectedKeys
  assert.ok(rulesText.includes('isValidMatch(incoming())'));
  assert.ok(rulesText.includes('isValidAthlete(incoming())'));
  assert.ok(rulesText.includes('isValidAthleteRecord(incoming(), athleteId)'));
  assert.ok(rulesText.includes('incoming().diff(existing()).affectedKeys().hasOnly('));
  // 8. Master Gate for /athletes/{athleteId}/records/{recordId}
  assert.ok(rulesText.includes('exists(/databases/$(database)/documents/athletes/$(athleteId))'));
  // 9. Terminal state lock
  assert.ok(rulesText.includes("existing().status != 'Selesai' || isHeadCoach()"));
  // 10. PII isolation on /users
  assert.ok(rulesText.includes('allow list: if false;'));
  // 11. Query enforcer on /matches list
  assert.ok(rulesText.includes('allow list: if existing().isPublished == true || isCoach();'));
});
