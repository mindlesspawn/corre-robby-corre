# iPhone App Store media — December 1, 2026

`iphone-en-US.mp4` is a 27-second preview assembled from actual iPhone 16 Pro Max simulator footage of the production app: character choice, counting help, dinosaur roar and dance party, bubbles, and a castle decoration reward. The soundtrack is the game's existing Sunny Steps music, added during editing; simulator capture did not include live game audio or narration. No generated gameplay, substituted interface, or fabricated rewards were used.

Source: checkout `3cc00d8c9527f5b2d024d667207bb68536a4afee`, whose last production app change is `84d80be`. The [native capture run](https://github.com/mindlesspawn/corre-robby-corre/actions/runs/46803140275) passed with a fresh iPhone 16 Pro Max simulator on iOS 18.6, Xcode 26.3. Startup, tutorial, repeated questions and idle waits were cut. The recording demonstrates actual count-along help after a mistaken choice; it is not a perfect-score playthrough.

Encoding: 886 × 1920 portrait, 30 fps, H.264 High Level 4.0, stereo AAC at 48 kHz, 27 seconds. The encoder verifies video duration and frame count independently of audio duration, as well as codec, dimensions and size. Source aspect ratio is preserved with minimal side padding. Exported frames and cut points were visually inspected. See `iphone-en-US-metadata.json` for the encoded-file details.

## Upload on the Mac

The uploaded app build does not need to be rebuilt for these media files. In Terminal:

```sh
cd ~/corre-robby-corre
git pull --ff-only
open store/app-preview
```

In App Store Connect, open the app's **Distribution → iOS version 1.0 → App Previews and Screenshots**. Use the large iPhone display slot for the English (U.S.) listing and upload `iphone-en-US.mp4`. This goes in the product-page preview area, **not the App Clip section**. App Clips are a separate feature which this project does not implement.

Choose a poster around **00:10**, showing the dinosaur and the other characters at the party. `iphone-en-US-poster.jpg` is a reference frame; select the poster from the uploaded video in App Store Connect. Apple may take time to process the video.

The five original PNGs in `screenshots/` are 1320 × 2868 native captures, in suggested listing order. They show character selection, matching quantities, counting help, the dance party and the castle reward. They are English iPhone captures; they do not replace any required iPad screenshots or provide Spanish-localized screen text.

Apple references: [App preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications/), [app preview guidance](https://developer.apple.com/app-store/app-previews/).

## Reviewer-only tip materials

Use the separate `store/review/` screenshots for each tip's **Review Information** field. Its refreshed 52-second walkthrough can be attached to **App Review Information**. Those captures use a local StoreKit catalog and do not establish that a sandbox purchase completed. Do not use the tip walkthrough as the public product-page preview.
