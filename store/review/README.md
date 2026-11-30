# Tip review materials

The November 30 capture script follows the current two-gate path: Home → Settings → typed parent question → Language, sound & more → Support the game → second parent question → tip menu. The first attempt failed at the language-screen lookup; the corrected helper is in commit `2e5a11f`. Its [replacement capture run](https://github.com/mindlesspawn/corre-robby-corre/actions/runs/46420381906) was queued waiting for a hosted Mac at handoff. No new captures have been verified or copied here yet. The files below remain historical; do not attach the older walkthrough as current navigation guidance.

To finish the refresh, download the replacement run's `ios-review-materials` artifact after it succeeds, inspect the PNGs and video, replace the four deliverables below, and update this provenance. A successful access recording still does not verify completed App Store Connect purchases.

Captured from the actual iOS app, source commit 2b90ed3ed57a257154df33a32750ca228612b95c, on an iPhone 16 Pro Max simulator running iOS 18.6 with Xcode 26.3.

- Upload tip-small.png, tip-medium.png, and tip-large.png to the corresponding product's Review Information screenshot field. They are identical copies of the original menu screenshot: that screen clearly shows all three optional tips and their prices. No screenshots were generated or retouched. Each PNG is 1320 × 2868, RGB.
- The 48-second silent tip-access-walkthrough.mp4 shows Home → Settings → scrolling to Support the game → the typed grown-up check → all three tips. A waiting interval was cut and the recording scaled to 660 × 1434; UI content was not changed. This is an access walkthrough, not proof of a completed purchase.

The walkthrough shows the earlier Settings layout. The current compact Settings menu shows Support the game without scrolling on supported upright phone sizes. The parent check and tip menu shown in the screenshots are unchanged.

The displayed catalog comes from Xcode's LOCAL StoreKit test configuration. The user confirmed the intended US prices: $0.99, $2.99, $4.99. No real money was charged. These captures do not verify the real App Store Connect products or Mexican-peso prices.

**Before submission:** verify purchases and cancellations in a signed build using Apple's sandbox or TestFlight. The hosted simulator captured the menu, but its purchase confirmation did not appear during the recording attempt. No successful purchase is claimed by these materials.

Suggested review attachment note:

> On Home, open Settings and answer the typed parent question. Expand Language, sound & more, choose Support the game, and answer the second parent question. The three consumable tips are optional, are not subscriptions, and unlock no content. Menu captures use the iOS Simulator with Xcode local StoreKit testing and do not verify successful purchases.

