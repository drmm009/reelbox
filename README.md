# ReelBox

Save short-video links (Instagram Reels, TikTok, YouTube Shorts, X, Facebook) straight from the phone's share sheet. Phase 1 only saves the link: no downloads, no network calls.

Stack: Expo SDK 58, TypeScript, Expo Router, `expo-share-intent` 9, `expo-sqlite`, `expo-dev-client`, EAS Build.

## Project layout

| Path | What it does |
| --- | --- |
| `src/app/_layout.tsx` | Wraps the app in `ShareIntentProvider` |
| `src/app/+native-intent.ts` | Routes the incoming share deep link to the list screen |
| `src/app/index.tsx` | List screen: handles incoming shares, tap to open, long-press to delete, empty state |
| `src/lib/url.ts` | Pure functions: `extractFirstUrl`, `detectPlatform`, `normalizeUrl`, `shortenUrl` |
| `src/lib/db.ts` | The only module that touches storage (SQLite table `saved_videos`) |
| `src/lib/__tests__/url.test.ts` | Unit tests for URL parsing and platform detection |

Duplicate handling: links are normalized before saving (per-share tracking params like YouTube `si`, Instagram `igsh`, X `s`/`t`, `utm_*` are dropped), and `url` is `UNIQUE`. Sharing the same video again does not add a row; the app scrolls to and highlights the existing one.

The bundle id / package name is `com.yourname.reelbox` in `app.json`. Change both `ios.bundleIdentifier` and `android.package` before your first build; changing them later means new credentials and a reinstall.

## Scripts

```bash
npm test                    # unit tests (platform detection etc.)
npm run typecheck           # tsc --noEmit
npm start                   # dev server for the development build (expo start --dev-client)
npm run build:android:dev   # EAS development build, Android .apk
npm run build:ios:dev       # EAS development build, iOS (internal distribution)
npm run device:ios:register # register an iPhone for internal distribution
```

## One-time manual steps (you)

1. Install Node 20+ and run `npm install` in this folder.
2. Create a free Expo account at expo.dev, then run `npx eas-cli@latest login`.
3. Run `npx eas-cli@latest init` once. It creates the EAS project and writes `extra.eas.projectId` (and `owner`) into `app.json`. Commit that change. (The share-intent README asks for this so EAS does not auto-add a second iOS extension target.)
4. For iOS only:
   - Join the Apple Developer Program (paid, $99/year). A free Apple ID cannot sign share extensions for device installs.
   - Register your iPhone: `npm run device:ios:register`, choose "Website", open the link/QR on the iPhone and install the profile it offers.
   - On the iPhone, turn on Developer Mode: Settings > Privacy & Security > Developer Mode (the phone restarts). This option appears after the first dev build is installed.

## Android: build, install, run

```bash
npm run build:android:dev
```

When the build finishes (about 10 to 20 minutes on the free tier), EAS prints a link and QR code. Open it on the Android phone, download the `.apk`, and allow "Install unknown apps" for your browser when asked.

Then start the dev server on your computer (phone and computer on the same Wi-Fi):

```bash
npm start            # if the phone cannot reach your computer: npx expo start --dev-client --tunnel
```

Open the ReelBox app on the phone; it shows the dev server it found (or scan the QR code from the terminal with the phone's camera).

Test:
1. The empty state reads "Open Instagram or TikTok, tap Share, choose ReelBox."
2. In Instagram open a Reel, tap Share, then "Share to..." / "More", choose ReelBox. The app opens, shows "Saved!", and the link appears at the top with an Instagram badge.
3. Repeat from TikTok (Share > More / Other) and YouTube (Short > Share > ReelBox).
4. Share the same Reel again: the notice says "Already saved" and no second row appears.
5. Share plain text with no link (for example from Notes): the notice says nothing was saved.
6. Tap a row to open the original video; long-press a row to delete it.

You only need a new build when native config changes (app.json plugins, new native libraries). JS changes reload from the dev server.

## iOS: build, install, run

iOS is configured after Android is confirmed working. The plugin already adds the iOS share extension with its defaults (web URL and web page sharing). The planned follow-up adds `NSExtensionActivationSupportsText` so apps that share text with a link inside (TikTok, X) also show ReelBox.

```bash
npm run build:ios:dev
```

The first run asks you to sign in to your Apple Developer account. Let EAS create the certificates and provisioning profiles; it handles two targets: the app (`com.yourname.reelbox`) and the share extension (`com.yourname.reelbox.share-extension`), plus the App Group `group.com.yourname.reelbox`. When asked which devices to include, select your registered iPhone.

When the build finishes, open the EAS link on the iPhone and tap Install. Then run `npm start` on your computer and open ReelBox on the phone.

Test the same steps as Android. In the iOS share sheet, ReelBox may be hidden at first: scroll the app row to the end, tap "More", and turn on ReelBox (you can drag it to the front).
