# App Store media — December 1, 2026

## Party screenshot refresh — December 4, 2026

`04-dance-party.png` in the three iPhone screenshot folders now shows the centered Skip party button and compact footer from production commit `771ca47`. The replacement was extracted at 409.5 seconds from the actual iPhone 16 Pro Max recording in the [successful native capture run](https://github.com/mindlesspawn/corre-robby-corre/actions/runs/47454745236). It shows the settled party camera, all four characters, and the actual app controls. No interface or character content was composited. The source frame is 1320 × 2868; the existing proportional export script produces the medium iPhone version at **1179 × 2556** and the 6.5-inch version at 1242 × 2688. All exports were checked as 8-bit RGB PNGs without alpha, and the medium screenshot was visually inspected.

For the owner's **medium iPhone** slot, replace only the old party image with `screenshots-iphone-medium/04-dance-party.png`. The medium ZIP has also been refreshed. Other screenshots and the December 1 preview video retain their earlier captures. This screenshot-only update requires no new app upload; the owner has already uploaded build 1.0 (2).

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

Select the screenshot folder that matches the **display label above the upload area**. The owner currently sees **medium iPhone**, so use `screenshots-iphone-medium/`:

| Upload slot | Folder | PNG dimensions |
| --- | --- | --- |
| Medium iPhone / iPhone with Dynamic Island (medium display) | `screenshots-iphone-medium/` | 1179 × 2556 |
| Large Dynamic Island iPhone / 6.9-inch | `screenshots/` | 1320 × 2868 |
| Large Face ID iPhone / 6.5-inch | `screenshots-iphone-6.5/` | 1242 × 2688 |

On the Mac, run `git pull --ff-only`, then `open store/app-preview/screenshots-iphone-medium`. Upload all five PNGs from that folder to the medium iPhone slot. The original large screenshots are valid for their own slot; uploading them to medium iPhone causes a dimensions error.

All five images show character selection, matching quantities, counting help, the dance party and the castle reward, in suggested order. The original `screenshots/` images are native simulator captures. The other sizes are exports of those same images, scaled proportionally with minimal side padding so no controls are cropped or stretched. `scripts/export-store-screenshot-sizes.mjs` verifies exact dimensions, 8-bit RGB and absence of alpha for every export. These are English iPhone captures; they do not replace required iPad screenshots or provide Spanish-localized screen text.

Apple references: [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), [App preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications/), [app preview guidance](https://developer.apple.com/app-store/app-previews/).

## 13-inch iPad screenshots

Download `screenshots-ipad-13.zip`, unzip it, and upload both PNGs under **App Previews and Screenshots → iPad → 13-inch display**. Alternatively, on the Mac run `git pull --ff-only`, then `open store/app-preview/screenshots-ipad-13`.

These are native **2064 × 2752**, 8-bit RGB screenshots without alpha from an iPad Pro 13-inch (M4) simulator running iOS 18.6. They show character selection and an actual untimed quantity-matching question. Neither image was resized, cropped, or reconstructed. Both were visually inspected, and their PNG headers were checked. The app binary does not need another upload for these listing images.

Source: checkout `9fa93a2`, [capture run](https://github.com/mindlesspawn/corre-robby-corre/actions/runs/46818172172). The native build and navigation to gameplay succeeded. The automation then failed its Help lookup because it used visible text rather than the button's accessibility label. The gameplay image was saved by teardown; the planned count-along image was not captured. The selector has been corrected from the captured accessibility tree but has not been rerun. This media capture is not a full iPad gameplay test.

## Reviewer-only tip materials

Use the separate `store/review/` screenshots for each tip's **Review Information** field. Its refreshed 52-second walkthrough can be attached to **App Review Information**. Those captures use a local StoreKit catalog and do not establish that a sandbox purchase completed. Do not use the tip walkthrough as the public product-page preview.
