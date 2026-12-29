# Mobile Build Guide — Capacitor (Android & iOS)

The University Tender Management System uses **one single React + TypeScript codebase** (`apps/web`) wrapped with **Capacitor 7** for Android and iOS. No separate React Native codebase exists.

## 1. Installed Capacitor Packages & Native Bridge

Configured in `apps/web/capacitor.config.ts` and `apps/web/src/services/native/capacitor.ts`:
- `@capacitor/core` & `@capacitor/cli`
- `@capacitor/android` & `@capacitor/ios`
- `@capacitor/status-bar` (dark navy institutional status bar `#0B192C`)
- `@capacitor/keyboard` (body resize & `--keyboard-height` CSS variable for keyboard-aware forms)
- `@capacitor/push-notifications` (permission request, registration token listener, foreground toast)
- `@capacitor/app` (deep-link `appUrlOpen` listener routed into React Router)

Mobile-first UX features built into the shared web app:
- `viewport-fit=cover` + `.safe-top` / `.safe-bottom` CSS safe-area insets
- Mobile bottom navigation bar (`DashboardLayout`) + slide-over drawer
- Responsive `DataTable` automatic card view on narrow screens (`< 768px`)
- Native HTML5 / mobile file picker via `FileUploadDropzone`

---

## 2. Building for Android (Windows / macOS / Linux)

### Prerequisites
- Android Studio (with Android SDK Platform 34+ & Build Tools)
- JDK 17+ (`JAVA_HOME` configured)

### Steps
```bash
# 1. Build production web bundle from apps/web
cd apps/web
npm run build

# 2. Add the Android native project (first time only)
npx cap add android

# 3. Sync web dist/ and native plugins into android/
npx cap sync android

# 4. Open in Android Studio to run on emulator or sign APK/AAB
npx cap open android
```

### External Native Configuration Required for Production Android
1. **Push Notifications (FCM):** Register `edu.university.tenders` in Firebase Console, download `google-services.json`, and place it at `apps/web/android/app/google-services.json`.
2. **Deep Links (App Links):** Configure `intent-filter` with `android:autoVerify="true"` in `AndroidManifest.xml` and host `/.well-known/assetlinks.json` on your production domain.
3. **Production API URL:** Ensure `apps/web/.env` sets `VITE_API_BASE_URL=https://api.tenders.university.edu/api/v1` and `VITE_USE_MOCK_API=false` before running `npm run build && npx cap sync android`.
4. **Release Signing:** Configure a release keystore in Android Studio (`Build -> Generate Signed Bundle / APK`) — never commit keystores or passwords to Git.

---

## 3. Building for iOS (macOS + Xcode Required)

> **Environment Note:** On Windows machines, Capacitor iOS configuration is prepared in `capacitor.config.ts` and `@capacitor/ios` is installed, but compiling/archiving an `.ipa` requires **macOS with Xcode 15+ and CocoaPods**.

### Steps on macOS
```bash
cd apps/web
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

### Required Xcode Configuration
1. **Signing & Capabilities:** Select your Apple Developer Team and bundle ID `edu.university.tenders`.
2. **Push Notifications:** Add **Push Notifications** and **Background Modes → Remote notifications**, and upload your APNs key to your push service.
3. **Universal Links:** Add **Associated Domains** (`applinks:tenders.university.edu`) and host `/.well-known/apple-app-site-association`.
4. **AppDelegate:** Forward `didRegisterForRemoteNotificationsWithDeviceToken` to Capacitor's `NotificationCenter` as documented in Capacitor Push Notifications docs.
