# Security Summary

**Reviewed Files**: 15
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Open Database Writes | `firestore.rules` | 166–217 | Anyone on the internet could write, edit, or delete member profiles and memory collections directly via the Firestore API without signing in. | Critical | Fixed | Enforced verified Google Admin authentication (`isAdmin()`), server-side UID ownership (`updatedBy`/`createdBy == request.auth.uid`), canonical role/URL validation, and non-whitespace checks. |
| Hardcoded Admin Password | `src/components/AdminStudioModal.tsx` | 72 | A static plaintext admin password (`ADMIN_SECRET`) was embedded directly in the client JavaScript bundle, making it extractable from browser DevTools. | Critical | Fixed | Removed the hardcoded password completely and replaced it with Firebase Google Sign-In (`signInWithGoogle` / `signOutAdmin`) verified by `onAuthStateChanged` in `src/App.tsx` and enforced server-side by `firestore.rules`. |
| Unsafe Link & Image URLs | `src/components/CastSection.tsx`, `src/components/Modals.tsx`, `src/components/ResilientImage.tsx` | 31, 243, 43 | Profile links and uploaded image URLs did not reject dangerous URI schemes such as `javascript:` or inline SVG/HTML data URLs. | High | Fixed | Added `src/utils/urlSafety.ts` (`sanitizeExternalHref`, `sanitizeImageSrc`, `isSafeHttpUrl`) plus matching RE2 regex guards (`isSafeImageUrl`, `isSafeWebUrl`) in `firestore.rules` to allow only safe `http(s):`, `/assets/`, and raster base64 images. |
| Unused Write Route & Missing Security Headers | `server.ts`, `firebase.json` | 111–198, 14 | Unused unauthenticated `GET`/`POST /api/messages` routes wrote visitor input to local disk (`data/guestbook.json`), and HTTP responses lacked defensive headers. | Medium | Fixed | Removed the unused `/api/messages` routes, disabled Express `x-powered-by`, and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` in both Express (`server.ts`) and Firebase Hosting (`firebase.json`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Database Access Control | `firestore.rules` | Default-deny catch-all at top; admin mutations require verified Google Sign-In (`email_verified == true` and allowlisted admin email or `/admins/{uid}` document), strict schema allowlists (`hasAll`/`hasOnly`/`affectedKeys`), immutable fields, and server timestamps (`request.time`). |
| Admin Authentication | `src/firebase.ts`, `src/App.tsx`, `src/components/AdminStudioModal.tsx` | No passwords or private keys in client code; admin UI unlocks only after Firebase Auth verifies a trusted Google account, and non-admin Google accounts are explicitly denied. |
| Output & URL Safety | `src/utils/urlSafety.ts`, `src/components/ResilientImage.tsx` | React automatic escaping is used everywhere (zero `dangerouslySetInnerHTML`), and every link/image URL passes strict protocol validation before rendering or saving. |
| HTTP & Hosting Headers | `server.ts`, `firebase.json` | Express and Firebase Hosting serve `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` while preserving iframe preview compatibility. |
| Dependency Audit | `package.json`, `bun.lock` | Checked via `bun audit`; flagged advisories live only in unused Node-side/Realtime Database sub-packages (`@grpc/grpc-js`, `websocket-driver`) and dev-time `eslint` (`minimatch`), none of which are executed in the browser SPA bundle. |

---

## PoC Verification

### 1. Unauthenticated or Non-Admin Database Write
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server-Side Authorization |
| Impact | Critical |
| Affected File | `firestore.rules:166-217` |
| Test Scenario | Unauthenticated attacker or signed-in non-admin visitor calls `setDoc(doc(db, 'cast_members', 'cindy'), { bio: 'Hacked', ... })` or `deleteDoc(doc(db, 'custom_polaroids', 'pol-1'))` directly via the Firebase Web SDK. |

#### How It Was Fixed
Every `create`, `update`, and `delete` rule on `cast_members`, `custom_polaroids`, `custom_episodes`, and `guestbook_messages` delete now requires `isAdmin()`, which checks `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped admin email (`cindy.hillary@ui.ac.id`) or an `/admins/{uid}` record.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct Firestore write request arrives for `/cast_members/cindy` without verified admin credentials | Request enters `match /cast_members/{memberId}` |
| 2 | Evaluates `isAdmin()` at `firestore.rules:29-34` | `request.auth` is `null` or fails email/admin record check |
| 3 | Firestore security engine rejects write | **Handled Safely (`PERMISSION_DENIED`)** |

#### Conclusion
**Fix Verified** - Attackers cannot alter member profiles or uploaded memories directly against Firestore even if they bypass the web UI completely.

---

### 2. Hardcoded Client Admin Password Extraction
#### Summary
| Field | Value |
|---|---|
| Issue Type | Hardcoded Client Credential |
| Impact | Critical |
| Affected File | `src/components/AdminStudioModal.tsx:72` |
| Test Scenario | Visitor inspects compiled JS bundle (`dist/assets/*.js`) searching for an admin password or calls `onUnlockSuccess()` via modified state. |

#### How It Was Fixed
Deleted `ADMIN_SECRET` and the password input gate; admin unlock state in `src/App.tsx` is now driven solely by `onAuthStateChanged(auth, ...)`, and all admin actions require a real verified Firebase `User` token matching `firestore.rules`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User opens Admin Studio (`src/components/AdminStudioModal.tsx:461`) | Prompted to click "Masuk dengan Google Admin" |
| 2 | `handleSignInGoogle` triggers Firebase `signInWithPopup` and `onAuthStateChanged` checks email verification / `/admins/{uid}` (`src/App.tsx:247-293`) | Unrecognized or unverified Google account stays locked (`isAdminUnlocked = false`) |
| 3 | Even if client state were tampered locally, Firestore write hits `firestore.rules:169` without valid token | **Handled Safely (No credential in bundle & server rejects writes)** |

#### Conclusion
**Fix Verified** - No admin secret exists in client source or production bundles, and server authorization cannot be bypassed from browser memory.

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
