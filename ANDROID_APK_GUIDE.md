# Building & Installing K Labs Tracker APK (GitHub + MT Manager)

K Labs Tracker is configured for **real online and offline Firebase persistence** inside an Android APK built with **Capacitor (`https://localhost` scheme)** — avoid `file://` Web-to-APK wrappers because they block IndexedDB, service workers, and Google Sign-In.

## 1. Build the APK via GitHub Actions (No PC / Android Studio Needed)
1. Push this project to a GitHub repository.
2. Open your repository on GitHub → **Actions** tab → **Build K Labs Tracker Android APK**.
3. Click **Run workflow** (leave `api_base_url` blank for Firebase + offline mode, or enter your deployed server URL for live news RSS & AI Advisor).
4. Wait ~3–5 minutes, then download the **`K-Labs-Tracker-debug`** artifact (`.zip`) and extract **`K-Labs-Tracker-debug.apk`**.

The workflow automatically bundles your exact extracted **KAROMO LABS** launcher/adaptive/notification icons from `public/android-icons/` and configures deep black `#050805` startup background.

## 2. Optional Re-Signing / Inspection with MT Manager
1. Open **MT Manager** on your Android phone and locate `K-Labs-Tracker-debug.apk`.
2. If you customize or re-sign it, tap the APK → **Function → Sign** using your keystore.
3. Tap **Install**.

*(Important: if you ever build a Trusted Web Activity (TWA) wrapper instead of Capacitor, re-signing in MT Manager changes the APK's SHA-256 fingerprint — update `assetlinks.json` to match the new fingerprint.)*

## 3. Required Firebase Console Setup (`gen-lang-client-0605949117`)
Before signing in on the installed APK:
1. **Authentication → Sign-in method → Email/Password**: toggle **Enable** and save. *(Recommended primary login inside Android APKs.)*
2. **Authentication → Settings → Authorized domains**: ensure **`localhost`** is listed (Capacitor runs at `https://localhost`). Also add your GitHub Pages or hosted domain if you use one.
3. **Google Sign-In note**: Android WebViews sometimes restrict Google OAuth popups (`disallowed_useragent`). The app automatically detects Android WebView and switches to redirect flow, and falls back clearly to Email/Password sign-in if Google blocks the embedded WebView.

## 4. What Works Online vs. Offline in the APK
| Feature | Online | Offline |
|---|---|---|
| Transactions, Funds, Goals, Investments, Budgets (Firebase Cloud) | Syncs live with Firestore | Cached in IndexedDB (`persistentLocalCache`); new edits queue and sync automatically once back online |
| Guest Mode | Works locally | Works 100% offline in `localStorage` |
| Official startup animation, icons, Appearance Centre (10 themes + bundled backgrounds) | Works | Works 100% offline |
| Live Financial News RSS & AI Advisor (`/api/*`) | Works if `VITE_API_BASE_URL` points to a running `server.ts` backend | Gracefully reports offline / unavailable without crashing |
