# ClearScope AI — Security Specification (Payload-First TDD)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document under `/users/{userId}` (profile, preferences, projects, and securityLogs) is strictly accessible only when `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
2. **No Profile Enumeration / PII Blanket Protection**: `/users` has no `allow list` rule; users can only `get` their own profile document.
3. **Immutable Identity & Timestamps**: `uid`, `ownerId`, `id`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` fields must match server `request.time`.
4. **Strict Keys & Size Bounds**: Every write validates required and allowed keys (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), strict types, ID regex `^[a-zA-Z0-9_\-]+$`, string `size()` caps, and list `size()` caps matching `firebase-blueprint.json`.
5. **Append-Only Audit Trail**: `/users/{userId}/securityLogs/{logId}` strictly forbids `update` operations so recorded security events cannot be tampered with.

## 2. The "Dirty Dozen" Malicious Payloads

1. **Unauthenticated Profile Read**: Guest attempts `GET /users/alice`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Project Read**: Bob (`uid: bob`) attempts `GET /users/alice/projects/proj-1`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Attacker with `email_verified: false` attempts `CREATE /users/attacker/projects/proj-1`. Expected: `PERMISSION_DENIED`.
4. **Owner Spoofing on Create**: Alice attempts `CREATE /users/alice/projects/proj-1` with `{ ownerId: "bob" }`. Expected: `PERMISSION_DENIED`.
5. **Ghost / Shadow Field Injection**: Alice attempts `CREATE /users/alice` with `{ ..., isAdmin: true }`. Expected: `PERMISSION_DENIED`.
6. **Project ID Poisoning**: Alice attempts `CREATE /users/alice/projects/bad id with spaces and $$$`. Expected: `PERMISSION_DENIED`.
7. **Denial-of-Wallet Oversized Text**: Alice attempts `CREATE /users/alice/projects/proj-1` with `sourceRequest` length `30000` (> `25000`). Expected: `PERMISSION_DENIED`.
8. **Forged Client Timestamp**: Alice attempts `CREATE /users/alice/securityLogs/log-1` with `createdAt` in 2020 (`!= request.time`). Expected: `PERMISSION_DENIED`.
9. **Immutable Owner Mutation**: Alice attempts `UPDATE /users/alice/projects/proj-1` changing `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
10. **Audit Log Tampering**: Alice attempts `UPDATE /users/alice/securityLogs/log-1` changing `summary` or `severity`. Expected: `PERMISSION_DENIED`.
11. **Invalid Enum Injection**: Alice attempts `UPDATE /users/alice/preferences/settings` with `{ theme: "neon-hacked" }`. Expected: `PERMISSION_DENIED`.
12. **Unbounded Array Bomb**: Alice attempts `UPDATE /users/alice/projects/proj-1` with `requirements` array of 150 items (> `100`). Expected: `PERMISSION_DENIED`.
