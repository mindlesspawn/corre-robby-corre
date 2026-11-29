# App Store creative assets

Prepared November 28, 2026 for `corre, robby, corre`, Apple app ID `6840480487`.

| Placement | Upload | Dimensions | Format |
| --- | --- | --- | --- |
| Header | [app-store-header.png](app-store-header.png) | 3840 × 1646 | Opaque 8-bit RGB PNG |
| Search Results | [app-store-search.png](app-store-search.png) | 1920 × 1280 | Opaque 8-bit RGB PNG |

The matching artwork uses the approved dinosaur, princess, limbless apple and ninja. Search artwork includes counting and shape cues. It contains no language-specific words, so the same files work in English and Spanish. The castle and trees are background details; every character and primary learning object sits inside the relevant art safe area.

## Upload

1. Open the app's iOS version page in App Store Connect.
2. Under **Product Page Information → Header and Search Results**, choose **Header** and upload `app-store-header.png`.
3. Choose **Search Results** and upload `app-store-search.png`.
4. Save the draft. Repeat for Spanish (Mexico), selecting the same existing assets through Browse Assets if available.
5. Use **Preview** for iPhone and iPad, available orientations and both languages. Verify the faces, crown, hands, feet and number tiles remain visible.

These are dedicated assets, so do not choose “Use header asset in search results”; that option is for Apple's universal format. Uploading or saving a draft does not submit the app. These files have not been uploaded or reviewed by Apple from this workspace.

Apple's creative placements appear on iOS 27 and iPadOS 27 or later. Continue preparing real screenshots for the listing and older systems. Creative art does not replace required screenshots or alter the game's deployment target.

## Export and verification

The built-in OpenAI image-generation tool made the artwork with the approved icon and actual model render as references. Original generations remain in the local generated-image library. [generation.json](generation.json) records prompts, generation identifiers, source dimensions and SHA-256 hashes.

`scripts/export-app-store-art.ps1` performs only the final bicubic resize and opaque RGB PNG export. The generated sources were 1913 × 822 for the header and 1536 × 1024 for search; the exports are upscaled to Apple's accepted sizes. No characters were redrawn during export.

Header art safe area: x=1097, y=493, width=1646, height=661. Search uses Apple's 3840 × 2560 template scaled to the accepted 1920 × 1280 size: x=418, y≈382.5, width=1084, height=515. The QA crop uses y=383, height=514 to stay conservatively inside it. Crops in `build/app-store-art-review/` are for inspection only; upload the full images above.

The exported dimensions and PNG color type are checked locally, and both safe-area crops are visually reviewed. Apple's actual device previews are still required because this browser connection cannot access the user's App Store Connect tab.

Sources checked November 28, 2026:

- [Creative asset specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications)
- [App Store asset best practices](https://developer.apple.com/app-store/asset-best-practices/)
- [Manage your App Store assets](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-your-app-store-assets)
