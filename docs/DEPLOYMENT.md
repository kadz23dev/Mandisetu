# Deployment Guide — Firebase + Vercel

## 1. Firebase Project Setup (Auth + Realtime Database)
1. Create a Firebase project in the Firebase Console.
2. Enable **Authentication** providers: Email/Password and Google.
3. Create a **Firebase Realtime Database** instance.
4. Deploy the strict security rules from `database.rules.json`:
   ```bash
   npx firebase-tools login
   npx firebase-tools use <your-firebase-project-id>
   npx firebase-tools deploy --only database
   ```
5. Generate a Firebase Admin Service Account key (Project Settings → Service Accounts) and extract `project_id`, `client_email`, and `private_key`. Never commit the JSON key file.

## 2. Vercel Production Deployment
1. Push the repository to a public GitHub repository on a single `main` branch.
2. Import the repository into Vercel (Framework Preset: **Next.js**).
3. Configure **Environment Variables** in Vercel Project Settings:
   - Client (`NEXT_PUBLIC_*`):
     - `NEXT_PUBLIC_FIREBASE_API_KEY`
     - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
     - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
     - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
     - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
     - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
     - `NEXT_PUBLIC_FIREBASE_APP_ID`
     - `NEXT_PUBLIC_DEFAULT_LOCALE=mr`
     - `NEXT_PUBLIC_DEMO_MODE=false` (once Firebase Admin keys are set)
   - Server-Only (NEVER prefix with `NEXT_PUBLIC_`):
     - `FIREBASE_PROJECT_ID` (must exactly match `NEXT_PUBLIC_FIREBASE_PROJECT_ID`)
     - `FIREBASE_CLIENT_EMAIL` (from the same Firebase project's Service Account JSON)
     - `FIREBASE_PRIVATE_KEY` (full PEM key with `\n` newlines preserved)
     - `FIREBASE_DATABASE_URL` (`https://<project>-default-rtdb.<region>.firebasedatabase.app`)
     - `GEMINI_API_KEY`
     - `GEMINI_MODEL=gemini-2.5-flash`
     - `SESSION_SECRET` (32+ random characters)
4. Add your Vercel production domain (`mandisetu-beta.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains** (so both desktop popup and mobile `signInWithRedirect` succeed).
5. Deploy and verify `/api/health` (`firebaseAuthAndRtdb: true`, `projectIdsMatch: true`), `/login`, `/`, `/markets`, `/netback`, `/fpo`, `/buyers`, `/orders`, and `/advisor`.

## 3. Pre-Deployment Verification Checklist
- `npm run typecheck` passes
- `npm run lint` passes
- `npm run test` passes
- `npm run build` passes
- `npm run test:e2e` passes (including axe-core accessibility scans)
- `.env.local` and service-account JSONs excluded via `.gitignore`
