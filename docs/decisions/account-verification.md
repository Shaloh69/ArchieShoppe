# Account verification with a student-ID photo (Phase 5E E11.5)

Status: API DONE (session 17, 2026-11-10): migration 20261110180000_verification_requests, /api/verification, verification.spec 5/5
(with account-deactivation, notifications, users: 30/30 on the server), migrate diff empty. Next: the shop profile section and the
admin side (step 5).

As built, differences from the plan: the photo type is read from the file's own bytes (JPEG/PNG/WebP magic numbers), not its name
or the browser's claim, and 413 above 8 MB (its own multer, not the shared 10 MB one); every response carries
`photoUrl` (`/api/verification/<id>/photo`) and never `photoPath`; PRIVATE_MEDIA_DIR defaults to a sibling of MEDIA_DIR named
`private-media` (live: `E:/UniThrift/private-media`, no .env change needed; dev: `server/private-media`, gitignored); the audit
also records VERIFICATION_REQUESTED; decide is exactly-once by a conditional update (two admins at once: one gets 409); the queue
hides deleted accounts and lists PENDING oldest first, decided ones newest first.

Owner 2026-11-10: "find missing parts of features" (from EngiRent: ID photo + staff queue). Today "Verify account" in admin /users
flips `User.isVerified` with nothing to look at; a student cannot ask to be verified.

## What exists (measured 2026-11-10)

- `User.isVerified Boolean` (default false; demo accounts seeded true). `PATCH /api/users/admin/:id {isVerified}` (admin) sets it
  directly, audited `USER_UPDATED`. Registration leaves it false.
- Every uploaded file so far (item photos, avatars, refund evidence, locker recordings, payment proofs) is stored under MEDIA_DIR and
  served publicly at `/media/...` by an unguessable name. A student-ID photo is personal data (name, ID number, face): it must not
  be reachable by URL alone.

## Plan (additive)

1. **Migration** `20261110180000_verification_requests`: table `verification_requests` (id, userId → users ON DELETE CASCADE,
   photoPath VARCHAR(255) (a path under PRIVATE_MEDIA_DIR, never a URL), mimeType, status ENUM PENDING / APPROVED / REFUSED,
   reason VARCHAR(500) NULL (the admin's, when refused), createdAt, decidedAt NULL, decidedById NULL); index (status, createdAt),
   (userId). Notification kind `VERIFICATION_DECIDED`.
2. **Private storage:** `PRIVATE_MEDIA_DIR` (default `<MEDIA_DIR>/../private`, outside the static `/media` root). Files are never
   served by express.static; `GET /api/verification/:id/photo` streams it to the request's owner or an admin only (401 / 403 /
   404 otherwise), `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`.
3. **Student:** `POST /api/verification` (multipart `photo`: jpg/png/webp up to 8 MB): one PENDING request at a time (409 if one is
   pending; 409 if already verified). `GET /api/verification/mine`: the latest request (status, reason, when) for the profile.
4. **Admin:** `GET /api/verification/admin?status=PENDING` (queue, oldest first, with the user's name, email, joined, listings and
   orders counts); `POST /api/verification/admin/:id/decide {approved, reason?}`: approve sets `isVerified = true`; refuse needs a
   reason (10 to 500) the student reads; both notify, audit `VERIFICATION_APPROVED` / `VERIFICATION_REFUSED`; a decided request
   is 409. No money moves. The existing `PATCH /api/users/admin/:id {isVerified}` keeps working (unchanged contract).
5. **Shop profile** (gated page, additive section): "Verify your student account": not verified → upload the ID photo (the
   template's dashed file box); pending → "Waiting for an admin" with the date; refused → the reason and "Send a new photo";
   verified → the verified line. **Admin /users** (existing look): the Verification panel/tab lists pending requests with the photo
   (through the private endpoint) and Approve / Refuse (template dialogs), or a NEW admin page if the panel cannot hold it.
6. **Tests first:** `qa/tests/api-audit/verification.spec.ts`: upload (type, size, one pending, already verified), the photo is
   NOT under /media and the private endpoint answers 401 anonymous / 403 another student / 200 owner and admin; the queue is admin
   only; approve sets isVerified and notifies; refuse needs a reason, stores it, notifies; deciding twice is 409; deleting the user
   (E8.3 complete delete) deletes the request rows and the file.
