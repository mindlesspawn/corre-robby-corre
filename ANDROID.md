# Google Play preparation

The Android app packages the same offline game as the website and iOS app. No separate game code or hosted website is needed to play. Robby requested Google Play on 28 November 2026 and needs to create a personal Play Console account. No account, paid registration, signed upload or store submission has been completed by the agent.

## Prepared project

- Package: `com.mindlesspawn.correrobbycorre`; version 1.0, version code 1.
- Capacitor Android 8.6.3, Android API 36 target, minimum API 24. A current Android System WebView and WebGL 2 capable device are needed for the 3D game.
- Four-character launcher icons and launch screen, all seven 3D models, artwork, music and English/Spanish voices bundled locally.
- Native Preferences saves progress and settings. Cloud backup and device transfer are excluded so the local-only privacy description remains accurate.
- Android Back closes sound settings, returns from adult pages, and pauses a round before returning Home. Back at Home backgrounds the app.
- Phones stay upright; tablets may rotate. Capacitor handles system bars and safe areas.
- The only requested app permission is Internet. There are no ad, analytics, account or notification SDKs.
- **Tips are not enabled on Android yet.** The iOS StoreKit plugin cannot run here; external support links remain browser-only. Resolve Android tipping separately before submission if tips are required for launch. Do not silently route Android users to Stripe or label the app as offering purchases before this is implemented and tested.

## Build and check

Use Node 22+, Android Studio Otter (2025.2.1) or newer, JDK 21, and the Android 36 SDK. Android work can be done on Windows or macOS.

```sh
npm ci
npm run android
npx cap open android
```

`npm run android` builds the game, syncs Capacitor and verifies the packaged assets, native plugin list, package ID and API target. Run it after every game change before building in Android Studio.

From `android/`, run `./gradlew :app:assembleDebug :app:bundleRelease :app:lintDebug` on macOS/Linux, or `gradlew.bat :app:assembleDebug :app:bundleRelease :app:lintDebug` on Windows. A debug APK is installable for review. The release AAB is **unsigned** until an upload key is configured; it is not ready to upload to Play Console.

The `Check Android app` GitHub workflow builds both files, runs the JavaScript suite, and runs an Android 16 emulator with Wi-Fi and mobile data disabled. Its instrumentation test checks first launch, English/Spanish Home, local persistence after Activity recreation, adult-area navigation, gameplay and Back. It saves screenshots and build/test reports in the `android-review-build` artifact. Successful CI is not a substitute for real phone/tablet playtesting.

Launcher art is exported mechanically from the approved `public/icon-512.png` with `scripts/export-android-art.ps1` on Windows. No artwork redesign is needed for an ordinary build.

## Next steps, one at a time

1. Create the [personal Play Console account](https://play.google.com/console/signup), pay Google's one-time US$25 registration fee, and complete the owner's identity/contact verification. The owner reviews agreements and enters payment details directly with Google.
2. Complete Android device verification in the Play Console mobile app. This requires access to a real supported Android phone, not just an emulator.
3. Create a **free game** named `corre, robby, corre`, primary English (United States), with Spanish (Latin America) localization. App package identity comes from the uploaded Android bundle. Include Mexico, the United States and desired European countries.
4. Review `store/google-play-listing.md`, add the public support email, screenshots and 1024×500 feature graphic, and complete content rating, Families target audience and Data safety declarations based on the final build. The 512×512 store icon is `public/icon-512.png`.
5. In Android Studio choose **Build → Generate Signed App Bundle / APK → Android App Bundle**. Create and securely back up an upload keystore outside the repository, then use Play App Signing. Never commit keys, passwords or `keystore.properties`. Increase `versionCode` for every subsequent upload.
6. Upload an internal test build and try a real phone and tablet: all four characters, all game types, six-gate rounds, trick at three correct answers, final party, sound/backgrounding, orientation, Back, offline restart, saved progress and the adult gate. Also test a lower-powered device and any Android tip implementation added later.
7. New personal accounts require a closed test with at least **12 testers opted in continuously for 14 days** before applying for production access. Recruit real testers and gather actual feedback; meeting the duration alone does not guarantee approval.
8. Apply for production access, resolve any requested work, then review and submit the final store release with the owner. Nothing in this preparation publishes the app.

## Primary references, checked 28 November 2026

- [Registration and fee](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [Real Android device verification](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en)
- [Closed testing and production access](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [API 36 requirement](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
- [Families requirements](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)
- [Payments policy FAQ, including its limited tipping exception](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)
- [Capacitor Android](https://capacitorjs.com/docs/android)
