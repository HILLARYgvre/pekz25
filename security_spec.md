# Security Specification & Payload Audit (Peksis 25)

## 1. Data Invariants
1. `cast_members/{memberId}`: Only verified admin (`cindy.hillary@ui.ac.id` or `/admins/{uid}`) may create, update, or delete. Member ID must match one of the 16 canonical squad IDs (`cindy`, `lim`, `fila`, `beauty`, `nai`, `adrian`, `adel`, `rena`, `marvel`, `eze`, `keyra`, `sheryl`, `mel`, `nia`, `daniel`, `shine`). Names and categories remain locked client-side and cannot be injected via extra fields.
2. `custom_polaroids/{polaroidId}` & `custom_episodes/{episodeId}`: Only verified admin may create, update, or delete; `createdBy == request.auth.uid` and `createdAt == request.time`. Array sizes bounded (`<= 16`).
3. `guestbook_messages/{entryId}`: Publicly readable (`get`, `list`). Anyone may create once per visitor per day because `entryId` is deterministically constrained to `dateKey + '_' + visitorId`, `allow update: if false`, and `allow delete: if isAdmin()`. `createdAt` must equal `request.time`.
4. `admins/{uid}`: Strictly restricted so only existing admins or the verified bootstrapped admin (`cindy.hillary@ui.ac.id`) can read/manage.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `setDoc` on `cast_members/cindy` -> rejected (`isAdmin()` required).
2. Signed-in non-admin user updating `cast_members/cindy` -> rejected (`isAdmin()` required).
3. Admin updating `cast_members/cindy` with extra ghost field `isVerified: true` -> rejected (`keys().hasOnly(...)`).
4. Admin writing `cast_members/unknown_person` -> rejected (`isValidMemberId`).
5. Unverified email spoof with `email_verified: false` -> rejected (`request.auth.token.email_verified == true`).
6. Unauthenticated `create` on `custom_polaroids/pol-1` -> rejected (`isAdmin()`).
7. Admin `create` on `custom_polaroids/pol-1` with forged `createdBy != request.auth.uid` -> rejected.
8. Admin `create` on `custom_episodes/ep-1` with > 16 `castNames` -> rejected.
9. Visitor `create` on `guestbook_messages/custom-id` where `entryId != dateKey + '_' + visitorId` -> rejected (prevents bypassing 1/day limit).
10. Visitor `update` on an existing `guestbook_messages/{entryId}` -> rejected (`allow update: if false`).
11. Visitor `delete` on `guestbook_messages/{entryId}` -> rejected (`allow delete: if isAdmin()`).
12. Visitor `create` on `guestbook_messages/{entryId}` with `text` > 140 chars or forged `createdAt != request.time` -> rejected.
