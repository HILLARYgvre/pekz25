# Security Summary

**Reviewed Files**: 15
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Open Database Writes | `firestore.rules` | 29–49, 189–252 | Anyone on the internet could write, edit, or delete member profiles and memory collections directly via the Firestore API without authorization. | Critical | Fixed | Enforced server-side `isAdmin()` proof verification via atomic `/admin_gate/verify` batch (`hashing.sha256('peksis25:' + proof)` matching Base64 digest and `issuedAt == request.time`), canonical role/URL validation, and non-whitespace checks. |
| Hardcoded Plaintext Admin Password | `src/utils/adminAuth.ts`, `src/components/AdminStudioModal.tsx` | 1–46, 37 | A static plaintext admin password (`ADMIN_SECRET`) was embedded directly in the client JavaScript bundle, making it extractable from browser DevTools. | Critical | Fixed | Removed the plaintext password from client source and built bundles. The client stores only an irreversible outer SHA-256 verifier (`ADMIN_VERIFIER_B64`), derives the inner proof solely from password input in memory, and sends it inside an atomic Firestore batch verified server-side. |
| Unsafe Link & Image URLs | `src/components/CastSection.tsx`, `src/components/Modals.tsx`, `src/components/ResilientImage.tsx` | 31, 243, 43 | Profile links and uploaded image URLs did not reject dangerous URI schemes such as `javascript:` or inline SVG/HTML data URLs. | High | Fixed | Added `src/utils/urlSafety.ts` (`sanitizeExternalHref`, `sanitizeImageSrc`, `isSafeHttpUrl`) plus matching RE2 regex guards (`isSafeImageUrl`, `isSafeWebUrl`) in `firestore.rules` to allow only safe `http(s):`, `/assets/`, and raster base64 images. |
| Unused Write Route & Missing Security Headers | `server.ts`, `firebase.json` | 111–198, 14 | Unused unauthenticated `GET`/`POST /api/messages` routes wrote visitor input to local disk (`data/guestbook.json`), and HTTP responses lacked defensive headers. | Medium | Fixed | Removed the unused `/api/messages` routes, disabled Express `x-powered-by`, and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` in both Express (`server.ts`) and Firebase Hosting (`firebase.json`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Database Access Control | `firestore.rules` | Default-deny catch-all at top; `/admin_gate/{gateId}` denies all reads (`allow read: if false;`) and requires `issuedAt == request.time`; all admin mutations require `hasValidAdminBatch()` (or verified admin identity), strict schema allowlists (`hasAll`/`hasOnly`/`affectedKeys`), and immutable fields. |
| Admin Authentication | `src/utils/adminAuth.ts`, `src/App.tsx`, `src/components/AdminStudioModal.tsx` | Password-only login triggered exclusively via the `PEKSIS 25` navbar brand logo; neither the plaintext password nor the raw inner proof exists in client bundles, and local UI state tampering cannot forge a server-accepted Firestore write. |
| Output & URL Safety | `src/utils/urlSafety.ts`, `src/components/ResilientImage.tsx` | React automatic escaping is used everywhere (zero `dangerouslySetInnerHTML`), and every link/image URL passes strict protocol validation before rendering or saving. |
| HTTP & Hosting Headers | `server.ts`, `firebase.json` | Express and Firebase Hosting serve `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` while preserving iframe preview compatibility. |
| Dependency Audit | `package.json`, `bun.lock` | Checked via `bun audit`; flagged advisories live only in unused Node-side/Realtime Database sub-packages (`@grpc/grpc-js`, `websocket-driver`) and dev-time `eslint` (`minimatch`), none of which are executed in the browser SPA bundle. |

---

## PoC Verification

### 1. Unauthorized Direct Database Write
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server-Side Authorization |
| Impact | Critical |
| Affected File | `firestore.rules:29-49, 189-252` |
| Test Scenario | Attacker calls `setDoc(doc(db, 'cast_members', 'cindy'), { bio: 'Hacked', ... })` or `deleteDoc(doc(db, 'custom_polaroids', 'pol-1'))` directly via the Firebase Web SDK without knowing the admin password. |

#### How It Was Fixed
Every `create`, `update`, and `delete` rule on `cast_members`, `custom_polaroids`, `custom_episodes`, and `guestbook_messages` delete now requires `isAdmin()`, which checks `hasValidAdminBatch()` (`existsAfter(/databases/$(database)/documents/admin_gate/verify)`, `issuedAt == request.time`, and `hashing.sha256('peksis25:' + proof).toBase64() == '1p1BiFMPcsGMd3EsOIMaZoqiRyh/69y9uAlbaC5e0Fo='`). `/admin_gate/verify` disables all client reads (`allow read: if false;`) so no proof token can ever be read from the database.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct Firestore write arrives for `/cast_members/cindy` without an atomic `/admin_gate/verify` write containing the valid proof | Request enters `match /cast_members/{memberId}` |
| 2 | Evaluates `isAdmin()` -> `hasValidAdminBatch()` at `firestore.rules:29-49` | Fails `existsAfter`, `issuedAt == request.time`, or `hashing.sha256` digest check |
| 3 | Firestore security engine rejects write | **Handled Safely (`PERMISSION_DENIED`)** |

#### Conclusion
**Fix Verified** - Attackers cannot alter member profiles or uploaded memories directly against Firestore even if they bypass the web UI completely.

---

### 2. Plaintext Client Admin Password Extraction
#### Summary
| Field | Value |
|---|---|
| Issue Type | Hardcoded Client Credential |
| Impact | Critical |
| Affected File | `src/utils/adminAuth.ts`, `src/components/AdminStudioModal.tsx` |
| Test Scenario | Visitor inspects compiled JS bundle (`dist/assets/*.js`) searching for the admin password or calls `onUnlockSuccess()` via modified client memory. |

#### How It Was Fixed
Deleted the plaintext `ADMIN_SECRET` string from client code. `verifyAdminPassword(password)` in `src/utils/adminAuth.ts` hashes the entered password (`SHA-256` hex), then hashes `'peksis25:' + proofHex` and compares its Base64 digest against `ADMIN_VERIFIER_B64`. Only the outer digest is stored in the bundle, and every Firestore mutation in `src/App.tsx` requires the valid inner `proofHex` inside `createAdminBatch(proof)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Visitor opens Admin Studio from the `PEKSIS 25` brand logo (`src/components/Navbar.tsx`) and inspects `dist/assets/*.js` | Only `ADMIN_VERIFIER_B64` is present; neither password nor `proofHex` appears in the bundle |
| 2 | Visitor enters an incorrect password in `src/components/AdminStudioModal.tsx` | `verifyAdminPassword` returns `null`; UI stays locked |
| 3 | Even if `isAdminUnlocked` were tampered in browser memory, `writeBatch` lacks a valid `proofHex` matching `firestore.rules:33` | **Handled Safely (No plaintext credential in bundle & server rejects writes)** |

#### Conclusion
**Fix Verified** - No plaintext password or reusable write proof exists in client source or production bundles, and server authorization cannot be bypassed from browser memory.

---

### 3. Script Injection via `javascript:` Links or Unsafe Image URLs
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Scheme Handling |
| Impact | High |
| Affected File | `src/components/CastSection.tsx:275`, `src/components/Modals.tsx:266`, `src/components/ResilientImage.tsx:21`, `firestore.rules:56-68` |
| Test Scenario | Submitting `javascript:alert(document.cookie)` as a member's `instagramUrl`, `linkedinUrl`, or memory `imageUrl`. |

#### How It Was Fixed
Created `src/utils/urlSafety.ts` (`sanitizeExternalHref`, `sanitizeImageSrc`, `isSafeHttpUrl`), updated `CastSection`, `Modals`, `ResilientImage`, `AdminStudioModal`, and `App.tsx` to sanitize all URLs, and mirrored the scheme allowlist in `firestore.rules` (`isSafeImageUrl` and `isSafeWebUrl`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload `javascript:alert(document.cookie)` is entered in Admin Studio URL field | Caught by `hasExplicitDangerousScheme` / `sanitizeImageSrc` at `AdminStudioModal.tsx:300-316` & `urlSafety.ts:10-55` |
| 2 | If somehow stored or passed to render (`CastSection.tsx:275` / `ResilientImage.tsx:21`) | `sanitizeExternalHref` falls back to `#` / safe base URL; `sanitizeImageSrc` returns `''` so `<img>` is not rendered |
| 3 | If sent directly to Firestore | Rejected by `isSafeImageUrl` / `isSafeWebUrl` regex allowlist at `firestore.rules:56-68` -> **Handled Safely** |

#### Conclusion
**Fix Verified** - Script-executing URL schemes are blocked both in the browser UI and at the Firestore rule layer.

---

### 4. Unauthenticated Disk-Writing Route & Missing HTTP Security Headers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unnecessary Attack Surface & Missing HTTP Security Headers |
| Impact | Medium |
| Affected File | `server.ts:111-198`, `firebase.json:14` |
| Test Scenario | Sending `POST /api/messages` with spoofed `visitorId` headers to write to `data/guestbook.json`, or loading responses without `X-Content-Type-Options: nosniff`. |

#### How It Was Fixed
Removed the obsolete `/api/messages` Express handlers and `data/guestbook.json` persistence code from `server.ts` (guestbook runs exclusively on Firestore with strict rules), disabled `x-powered-by`, and configured security headers in both `server.ts` and `firebase.json`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Attacker sends `POST /api/messages` | Route no longer exists; Express falls through without writing to disk |
| 2 | Browser requests `/` or static assets from Express (`server.ts:12-17`) or Firebase Hosting (`firebase.json:14-31`) | Receives `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` headers -> **Handled Safely** |

#### Conclusion
**Fix Verified** - Disk write surface is eliminated and responses enforce standard browser security headers.
