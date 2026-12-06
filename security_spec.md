# Security Specification — KUMITE PRO Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false`).
2. **Verified Coach Write Authority**: Only a verified Head Coach (`request.auth.token.email == 'iqb.anwarr@gmail.com' && request.auth.token.email_verified == true`) or an active UID present in `/coaches/{uid}` with `email_verified == true` may create, update, or delete documents in `/matches/{matchId}`.
3. **Published Schedule Visibility**: Athletes (including unauthenticated portal visitors) may read/list `/matches/{matchId}` ONLY when `resource.data.isPublished == true`. Draft schedules (`isPublished == false`) are strictly restricted to verified coaches.
4. **PII Isolation**: `/users/{userId}` stores email and displayName; `get`, `create`, and `update` are strictly restricted to `request.auth.uid == userId`. No blanket `list` or cross-user `get` is permitted, and no `role`/`isAdmin` field is accepted in `/users/{userId}`.
5. **No Self-Assigned Coach Role**: `/coaches/{coachId}` writes are strictly restricted to the verified Head Coach (`isHeadCoach()`).
6. **Immutability & Temporal Integrity**: On `/matches/{matchId}`, `createdBy` and `createdAt` are immutable after creation, `createdAt == request.time` on create, and `updatedAt == request.time` on create and update.
7. **Terminal State Locking**: Once a match reaches `status == 'Selesai'`, regular coaches cannot modify it; only `isHeadCoach()` can override for post-match corrections.

## 2. The "Dirty Dozen" Attack Payloads (All MUST fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Match Create**: Valid match payload + ghost field `isAdminApproved: true` -> blocked by `hasOnly(...)`.
2. **Unauthenticated Match Write**: Athlete attempts to create/edit a match schedule -> blocked by `isCoach()`.
3. **Unverified Email Spoofing**: Token with `email: 'iqb.anwarr@gmail.com'` and `email_verified: false` -> blocked by `email_verified == true`.
4. **Identity Spoofing (`createdBy`)**: Coach creates match with `createdBy: 'other-coach-uid'` -> blocked by `data.createdBy == request.auth.uid`.
5. **ID Poisoning**: Document ID longer than 128 chars or containing invalid symbols `../bad$id` -> blocked by `isValidId(matchId)`.
6. **Client Timestamp Forgery**: `createdAt` set to past/future client timestamp instead of `request.time` -> blocked by `incoming().createdAt == request.time`.
7. **Unbounded Array / Resource Poisoning**: `athletes` array with > 20 items or `coachBrief` > 600 chars -> blocked by `.size()` guards.
8. **Invalid Enum / Value Poisoning on Update**: Update allowed key `status` to `'Hacked'` or a boolean -> blocked because `isValidMatch(incoming())` wraps the entire update block.
9. **Immutable Field Tampering**: Update tries to change `createdBy` or `createdAt` -> blocked by `affectedKeys().hasOnly(...)` and equality checks.
10. **Terminal State Bypass**: Non-head coach updates a match already in `status == 'Selesai'` -> blocked by `existing().status != 'Selesai' || isHeadCoach()`.
11. **PII Cross-User Read / Self-Role Escalation**: User A reads `/users/userB` or writes `{ role: 'coach' }` into `/users/userA` -> blocked by `isOwner()` and `hasOnly(...)`.
12. **Unpublished Schedule Scraping**: Unauthenticated client lists `/matches` without `where('isPublished', '==', true)` -> blocked because `allow list` evaluates `resource.data.isPublished == true || isCoach()`.
13. **Orphaned Athlete Record / Unverified Access**: Writing `/athletes/{athleteId}/records/{recordId}` where `/athletes/{athleteId}` does not exist or `incoming().athleteId != athleteId` or by a non-coach -> blocked by Master Gate `exists(/databases/$(database)/documents/athletes/$(athleteId))`, `isValidAthleteRecord(incoming(), athleteId)`, and `isCoach()`.

