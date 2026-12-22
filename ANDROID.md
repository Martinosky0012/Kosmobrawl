# KOSMOBRAWL — Android APK & Auto-Update Guide

Kosmobrawl wraps its web client (`public/` + `shared/` + bundled PixiJS & Socket.IO) into a native Android **APK** using **Capacitor**. You do **not** need Android Studio installed on your PC — **GitHub Actions** builds and publishes a fresh APK automatically on every push.

---

## 1. Trigger a Build (No Android Studio Needed)
1. Commit and push your changes to GitHub (`master` or `main`), via IntelliJ or:
   ```powershell
   git add .
   git commit -m "Add Android APK support"
   git push -u origin master
   ```
2. Open the **Actions** tab on `https://github.com/Martinosky0012/Kosmobrawl`.
3. In ~2 minutes, the **Build Android APK** workflow finishes and publishes a new **GitHub Release** with:
   - `Kosmobrawl-latest.apk`
   - `Kosmobrawl-v0.3.<build>.apk`

> **Note:** GitHub Actions caches a persistent debug keystore (`kosmobrawl-debug-keystore-v1`) so every build uses the same signature — installing a new APK updates in-place **without wiping your Solo Expedition save**. (Before Google Play Store release, switch to a proper release keystore.)

---

## 2. Install on Your Android Phone
1. On your phone, open:
   `https://github.com/Martinosky0012/Kosmobrawl/releases/latest`
2. Tap **`Kosmobrawl-latest.apk`** to download.
3. Open the downloaded file and allow **"Install from unknown sources"** if prompted.
4. Launch **Kosmobrawl** (starts in landscape with **Solo Expedition** selected by default so it works 100% offline!).

---

## 3. Easy 1-Tap Updates from GitHub (Obtainium)
To update your phone directly from GitHub whenever you push new changes:
1. Install **Obtainium** (free, open-source Android app from GitHub/F-Droid).
2. Open Obtainium → tap **Add App**.
3. Paste:
   `https://github.com/Martinosky0012/Kosmobrawl`
4. Tap **Add** — Obtainium watches your GitHub Releases and gives you 1-tap update notifications every time a new APK finishes building, keeping your Solo saves intact!

---

## 4. Playing Multiplayer from Your Phone
On the main menu, tap **MULTIPLAYER .IO**. In the Android app a **MULTIPLAYER SERVER URL** field appears:
- **Internet / Home Server PC:** `http://kosmobrawl.duckdns.org:3000` (default)
- **Same Wi-Fi LAN test:** `http://192.168.x.x:3000` (your PC's local IP from `ipconfig`)

Your Android phone plays against desktop browser players on the exact same server!

---

## 5. Optional: Build the APK Locally on Windows
If you ever want to build offline without GitHub:
1. Install **JDK 21** (e.g., Eclipse Temurin) and **Android Studio** (with Android SDK).
2. Run:
   ```powershell
   npm.cmd run android:prepare
   npx.cmd cap open android
   ```
3. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
