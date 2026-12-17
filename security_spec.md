# POWERIX Firestore Security Specification

## 1. Data Invariants
1. Public catalog documents (`companies`, `categories`, `products`, `product_documents`, `official_sources`) can only be read publicly when `resource.data.visibility == 'public'`, and can only be created, updated, or deleted by verified admins.
2. User profiles (`users/{userId}`) contain PII (`email`) and are strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`) or a verified admin.
3. Users cannot self-assign admin privileges on `/users/{userId}` or write to `/admins/{adminId}`.
4. Favorites (`favorites/{favoriteId}`) and search history (`search_history/{historyId}`) require `userId == request.auth.uid`, `email_verified == true`, and strict field allowlists.
5. `sync_logs/{logId}` is strictly restricted to verified admins.
6. All document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars), and all strings enforce `.size()` bounds.
7. All `createdAt` and `updatedAt` timestamps on Firestore writes are enforced via `request.time`.

## 2. Adversarial Payloads (Dirty Dozen)
1. Unauthenticated write to `/products/malicious` -> `PERMISSION_DENIED`
2. Non-admin authenticated user creating `/companies/fake` -> `PERMISSION_DENIED`
3. Non-admin user reading another user's `/users/otherUid` -> `PERMISSION_DENIED`
4. User writing `/users/uid` with unverified email (`email_verified: false`) -> `PERMISSION_DENIED`
5. User injecting shadow field `isAdmin: true` into `/users/uid` -> `PERMISSION_DENIED`
6. Non-admin writing to `/admins/uid` -> `PERMISSION_DENIED`
7. User creating `/favorites/fav1` with `userId: "victimUid"` -> `PERMISSION_DENIED`
8. User reading `/favorites/otherFav` belonging to another UID -> `PERMISSION_DENIED`
9. User submitting `/search_history/h1` with 2KB oversized `query` string -> `PERMISSION_DENIED`
10. Admin creating `/products/p1` with `createdAt` forged in the past instead of `request.time` -> `PERMISSION_DENIED`
11. Unauthenticated list query on `/products` without `visibility == 'public'` filter -> `PERMISSION_DENIED`
12. Non-admin reading or writing `/sync_logs/log1` -> `PERMISSION_DENIED`
