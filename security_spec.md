# Chat'Pitre Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Unauthenticated or unverified-email users cannot read or write any household, meal, appointment, or user profile document.
2. Every household subcollection document (`meals`, `appointments`, `members`) enforces the Master Gate: the caller must be an active member of `/households/{householdId}/members/{request.auth.uid}` (or owner creating their own initial household/membership atomically).
3. PII (`users/{userId}/private/profile`) is strictly isolated to `request.auth.uid == userId`.
4. All document IDs (`householdId`, `mealId`, `appointmentId`, `memberUid`, `userId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
5. `createdAt` and `updatedAt` (and `joinedAt`) must strictly equal `request.time` on create; `createdAt`, `ownerId`, and `authorId` are immutable on update.
6. `appointments` reaching terminal status `completed` cannot be transitioned back to `upcoming`.
7. `caregivers` array is strictly bounded (`size() >= 1 && size() <= 6`) with string type validation on the first element.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /households/h1/meals/m1` with `auth = null`.
2. **Unverified Email Write**: `CREATE /households/h1` with `email_verified = false`.
3. **Identity Spoofing on Household Create**: `CREATE /households/h1` with `ownerId: "victim_uid"` while `auth.uid = "attacker_uid"`.
4. **Shadow Field Injection on Meal Create**: `CREATE /households/h1/meals/m1` with valid fields + `isAdmin: true`.
5. **Cross-Household Meal Read/List**: `LIST /households/h1/meals` by authenticated user who is NOT in `/households/h1/members/{uid}`.
6. **Author Spoofing on Meal Create**: `CREATE /households/h1/meals/m1` by member with `authorId: "other_member"`.
7. **ID Poisoning**: `CREATE /households/h1/meals/<1500-char-junk-id>` -> fails `isValidId()`.
8. **Type / Boundary Poisoning on Meal**: `CREATE /households/h1/meals/m1` with `grams: 99999` or `note: <500-char string>`.
9. **Client Timestamp Forgery**: `CREATE /households/h1/meals/m1` with `createdAt: Timestamp(2020-01-01)`.
10. **Immutable Field Mutation**: `UPDATE /households/h1/meals/m1` changing `authorId` or `createdAt`.
11. **Terminal State Reversal**: `UPDATE /households/h1/appointments/a1` (where `existing().status == "completed"`) setting `status: "upcoming"`.
12. **PII Leak Attempt**: `GET /users/victim_uid/private/profile` by `auth.uid = "attacker_uid"`.
