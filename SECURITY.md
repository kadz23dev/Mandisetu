# MandiSetu Security Architecture & Controls

## 1. Authentication & Session Integrity
- **Production Mode (Firebase Auth + Server Verification):**
  - Client authenticates via Firebase Authentication (`src/lib/firebase/client.ts`) and exchanges the Firebase ID token at `POST /api/auth/session`.
  - Server verifies ID tokens and session cookies (`__mandisetu_session`) using Firebase Admin SDK (`verifyIdToken(token, true)` / `verifySessionCookie(cookie, true)` with revocation checking in `src/lib/security/auth-guard.ts`).
  - Authoritative role (`farmer`, `fpo_manager`, `buyer`, `admin`) and tenant memberships (`fpoId`, `buyerOrgId`) are fetched from Firebase Realtime Database (`users/{uid}`) on the server—client claims are never trusted blindly.
- **Demo Sandbox Mode (When Firebase Admin Credentials Are Unconfigured):**
  - Clearly badged at the top of every page (`DEMO SANDBOX — Illustrative synthetic data`).
  - Uses an HMAC-SHA256 signed, `HttpOnly`, `SameSite=Lax` cookie (`__mandisetu_demo_session`) verified with `crypto.timingSafeEqual`.
  - Demo sandbox role switching is explicitly blocked with HTTP `403` whenever `FIREBASE_PROJECT_ID` / Firebase Admin is configured or `NEXT_PUBLIC_DEMO_MODE=false`.
  - `localStorage` is NEVER claimed as secure persistence (used only for non-sensitive UI language preference).

## 2. Firebase Realtime Database Security Rules (`database.rules.json`)
- **Default Deny:** `".read": false, ".write": false` at root.
- **Tenant & Role Isolation:**
  - `users/{uid}`: Readable/writable only by `{uid}` or `admin`; users cannot self-escalate `role` to `admin`.
  - `farmer_pledges/{pledgeId}`: Readable ONLY by owning `farmerUserId`, assigned `fpo_members/{fpoId}/{uid}`, or `admin`. Buyers can NEVER read individual farmer pledges or farmer PII.
  - `collective_lots/{lotId}`: Buyers can read only `ready`, `offered`, or `matched` lots; individual farmer pledges are stripped from buyer views.
  - `buyer_profiles/{orgId}/reviewStatus`: Writable ONLY by `admin` (buyers cannot self-verify).
  - `order_events` & `audit_events`: Append-only (`!data.exists() && newData.exists()`); updates and deletes are blocked at the database rule level.
- **Schema & Quantity Invariants:**
  - `availableQuantity > 0`, `allocatedQuantity >= 0`, `allocatedQuantity <= availableQuantity`.
  - `minPricePaise <= modalPricePaise <= maxPricePaise`.

## 3. API & Application Hardening
- **Validation:** Every mutation route parses JSON safely and validates payloads with strict `zod` schemas (`src/lib/security/api-response.ts`).
- **Rate Limiting:** Sliding-window rate limiter (`src/lib/security/rate-limit.ts`) on `/api/auth/session`, `/api/assistant/explain`, `/api/farmer/pledges`, and `/api/buyer/lots/[id]/offers` returning HTTP `429` with `Retry-After`.
- **Idempotency & Concurrency:**
  - State-changing endpoints (`POST /api/farmer/pledges`, `POST /api/fpo/lots/[id]/allocate-pledge`, `POST /api/fpo/offers/[id]/accept`, `POST /api/fpo/orders/[id]/settlements`) honour `Idempotency-Key`.
  - Pledge allocation uses Firebase RTDB `transaction()` when Firebase Admin is configured, and an async mutex lock (`withMemoryLock`) in demo sandbox mode to prevent concurrent double allocation.
- **AI Prompt-Injection & Grounding Guard:**
  - `GEMINI_API_KEY` is server-only (`src/lib/ai/gemini.ts`, never prefixed with `NEXT_PUBLIC_`).
  - User text is sanitized (`src/lib/security/sanitize.ts`) before entering Gemini prompts.
  - Gemini output is validated against `GeminiStructuredResponseSchema` (`src/domain/gemini-schema.ts`), blocking profit guarantees and stripping fabricated record IDs.
- **HTTP Security Headers (`next.config.ts`):**
  - `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self), payment=()`, and strict `Content-Security-Policy`.
- **Privacy Minimization:**
  - No Aadhaar, PAN, bank account numbers, or precise farmer GPS coordinates are collected or exposed publicly.
