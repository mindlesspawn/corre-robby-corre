# iOS preparation — 28 November 2026

Prepared for the next Mac build. This is a source/project handoff, not a signed IPA or an App Store submission.

## Included changes

- All four Tripo characters, the refined princess face and visible blush, and the dinosaur's articulated silent roar.
- Persistent greeting waves, occasional individual tricks, and the longer group victory dance.
- Three themed environments with clear lanes. Yellow brick is restricted to castle levels with the Princess character in Princess mode.
- The larger labeled Home button.

## Verified locally

- All 48 JavaScript tests pass.
- Production assets built and synchronized into the iOS project; 1,058 files match byte for byte.
- All seven model files, embedded textures, voice/music, Home artwork, privacy page, and license notices are bundled.
- Production smoke check served the exact iOS asset directory from a nested local path with external requests blocked. All seven models loaded, no model fallbacks or page errors occurred, and the character picker and gameplay opened.
- The same smoke check removed Array.prototype.at, AbortSignal.timeout, and CanvasRenderingContext2D.roundRect. The updated code does not require them. The Vite syntax target now matches the native iOS 15 minimum. This is a compatibility check, not a substitute for running an iOS 15 device.
- Native plist XML parses, the app ID matches across Capacitor and Xcode, and privacy/artwork/plugin references are present in the project.
- Future npm run ios calls finish with scripts/check-ios-assets.mjs to catch stale or missing bundles.

Compatibility references: [Safari 15.4 JavaScript additions](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/), [WebKit AbortSignal.timeout implementation](https://bugs.webkit.org/show_bug.cgi?id=236039), and [HTML canvas API support](https://html.spec.whatwg.org/dev/canvas.html).

## Mac handoff

The transfer ZIP contains the preparation snapshot: source, all shipped assets, the synchronized Xcode project, and SHA-256 checksums. The same game changes are included in the subsequent source release for the public website. A fresh clone or pull followed by `npm ci` and `npm run ios` rebuilds the current native bundle. The original generation work files remain in the PC workspace; concise generation records are included in the ZIP.

First step for Robby: open Xcode on the Mac and confirm it is installed. Continue one step at a time. After transferring and extracting the ZIP, the reference commands from the extracted project folder are:

```sh
npm ci
npm run ios
npx cap open ios
```

App ID: com.mindlesspawn.correrobbycorre. App version: 1.0. Build: 1, unchanged because no upload is recorded here. Use a new build number if this number has already been uploaded.

## Still requires the Mac/account holder

- Native signing, archive validation, and physical iPhone/iPad checks. Xcode and Swift are unavailable on this Windows machine. No hosted-Mac workflow ran during the original local preparation; the source release runs the separate Check iOS app workflow for unsigned simulator compilation.
- Test saved progress, audio/mute, safe areas, background/resume, offline launch, the new model animations, and device performance.
- Existing App Store setup items in launch-checklist.md: screenshots, optional tip products and sandbox validation, metadata/distribution including Mexico, and outstanding asset entitlement records. The prior audio-rights review exclusion still applies.
