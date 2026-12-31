# SKY FALLING — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unmatched path is strictly denied for read and write.
2. **PII Isolation**: `users/{userId}` contains `email` and is readable/writable **only** by the owning authenticated user (`request.auth.uid == userId`). `rankings/{rankingId}` contains zero PII (no email, phone, or photo URL).
3. **Deterministic Anti-Spam Ranking Key**: Every ranking document ID **must** equal `${request.auth.uid}_${difficulty}` so a single player can store at most one record per difficulty tier.
4. **Verified Identity & Immutability**: All writes require `request.auth != null && request.auth.token.email_verified == true`. `uid`, `difficulty`, and `createdAt` are immutable after creation.
5. **Monotonic Best-Score Integrity**: Score updates on `rankings/{rankingId}` are allowed **only** when `incoming().score > existing().score`. A separate nickname-sync action branch updates only `['nickname', 'updatedAt']`.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
7. **Strict Keys & Bounds**: Every create enforces `hasAll` + `hasOnly`, every update enforces `affectedKeys().hasOnly(...)`, every string enforces `size()` bounds, and numeric fields enforce strict min/max ranges.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user profile read**: User B attempts `get /users/{userA}`. -> **PERMISSION_DENIED**
2. **Profile list scraping**: Authenticated user attempts `list /users`. -> **PERMISSION_DENIED**
3. **Spoofed UID on ranking create**: User A creates `/rankings/{userB}_normal` with `uid: userB`. -> **PERMISSION_DENIED**
4. **Ghost field / Shadow create**: User A creates ranking with extra field `isAdmin: true`. -> **PERMISSION_DENIED**
5. **Unverified email write**: User with `email_verified: false` attempts ranking create. -> **PERMISSION_DENIED**
6. **Invalid difficulty enum**: Ranking create with `difficulty: "godmode"`. -> **PERMISSION_DENIED**
7. **Score overflow poisoning**: Ranking create with `score: 999999999`. -> **PERMISSION_DENIED**
8. **Score downgrade / overwrite**: User A updates ranking with `score: 10` when existing is `5000`. -> **PERMISSION_DENIED**
9. **Client-forged timestamp**: Ranking create with `createdAt: "2020-01-01T00:00:00Z"`. -> **PERMISSION_DENIED**
10. **Nickname poisoning**: Profile or ranking write with 500-character nickname string. -> **PERMISSION_DENIED**
11. **Arbitrary ID spam**: Ranking create at `/rankings/random_spam_id_123`. -> **PERMISSION_DENIED**
12. **Mutating immutable field**: User A updates `uid`, `difficulty`, or `createdAt` on ranking. -> **PERMISSION_DENIED**

## 3. Red Team Audit Checklist
- Identity spoofing: blocked by `incoming().uid == request.auth.uid` and `rankingId == request.auth.uid + '_' + incoming().difficulty`.
- PII leak: blocked by split collection (`email` exists only in owner-only `/users/{userId}`).
- Shadow fields: blocked by `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.
- Value poisoning: blocked by `isValidUserProfile(incoming())` / `isValidRankingEntry(incoming())` wrapping both `create` and `update`.
- Query scraping: `allow list` on `/rankings` explicitly checks `resource.data.difficulty in ['easy', 'normal', 'hard', 'impossible']`, and `/users` disallows `list` entirely.
