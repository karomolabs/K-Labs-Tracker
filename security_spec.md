# K Labs Tracker — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Users can NEVER assign themselves `role: 'admin'` or elevate privileges on profile creation or update; `role` is restricted to `'member'`.
3. `createdAt` must equal `request.time` on creation and is immutable on update. `updatedAt` must equal `request.time` on both create and update.
4. `userId` and `id` fields must match their path wildcards and remain immutable on update.
5. `auditLogs` and `backups` are append-only: clients can create valid records and read their own records, but can NEVER update or delete them.
6. All string fields enforce explicit maximum lengths matching `firebase-blueprint.json`; all bounded arrays (`allocations`, `items`) enforce `.size() <= 12`.
7. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
8. Guest mode uses strictly local in-memory/localStorage demo state and NEVER writes to or reads from Firestore.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User A attempts `get /users/userB/funds/fund1`.
2. **Cross-Tenant List**: User A attempts `list /users/userB/transactions`.
3. **Role Escalation on Create**: User creates `/users/{uid}` with `{ role: "admin" }`.
4. **Role Escalation on Update**: User updates `/users/{uid}` setting `{ role: "admin" }`.
5. **Shadow Ghost Field**: User creates a fund with extra undocumented key `{ isVerified: true }`.
6. **Owner Spoofing**: User A creates a transaction under `/users/userA/transactions/t1` with `{ userId: "userB" }`.
7. **Unverified Email Write**: Authenticated user with `email_verified: false` writes to `/users/{uid}/funds/f1`.
8. **ID Poisoning**: User attempts to create a fund at `/users/{uid}/funds/invalid$id!with*spaces`.
9. **Timestamp Forgery**: User creates a transaction with a backdated client `createdAt` instead of `serverTimestamp()`.
10. **Audit Log Tampering**: User attempts `update` or `delete` on `/users/{uid}/auditLogs/log1`.
11. **Array Bomb**: User writes a fund with 200 items in `allocations`.
12. **Value Poisoning on Update**: User updates a transaction's `amount` to a string `"1000"` or negative number `-50`.

## 3. Verification Note
Security rules are enforced in `/firestore.rules` with zero blanket reads, strict key allowlists (`hasAll` + `hasOnly`), `affectedKeys().hasOnly(...)` action-based updates, immutable fields, and strict `email_verified == true` checks. Users should review and customize rules before broad public deployment.
