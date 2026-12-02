# Tip review materials

Refreshed December 1, 2026 from production app code with the current Age & settings entry. Source checkout: `3cc00d8c9527f5b2d024d667207bb68536a4afee`. The [native capture run](https://github.com/mindlesspawn/corre-robby-corre/actions/runs/46803141001) passed on an iPhone 16 Pro Max simulator, iOS 18.6, Xcode 26.3. The contact sheet and tip menu were visually checked.

- Upload `tip-small.png`, `tip-medium.png`, and `tip-large.png` to the corresponding product's Review Information screenshot field. Each original full-resolution capture shows all three optional tips and their US prices.
- Optionally attach `tip-access-walkthrough.mp4` under the app version's App Review Information. This approximately 52-second silent recording shows Home → Age & settings → Language, sound & more → Support the game → typed parent question → tip menu. Launch overhead and 35 seconds of idle waiting on Home were removed; the footage was scaled to 660 × 1434. No UI or interactions were fabricated.

The catalog uses Xcode's **local StoreKit test configuration** at the owner's confirmed US prices: $0.99, $2.99, and $4.99. No money was charged. These captures demonstrate access to the menu, not a completed purchase, App Store Connect product availability, or Mexican-peso pricing. The owner has checked sign-in/cancellation on a signed phone build; a completed sandbox purchase remains unverified.

Approximate walkthrough chapters:

- 00:00 — Home and the labeled Age & settings button
- 00:08 — Age setup, without a parental lock
- 00:12 — Language, sound & more
- 00:19 — Tip parent question
- 00:47 — All three tip prices

Suggested review attachment note:

> Open Age & settings, expand Language, sound & more, choose Support the game, and answer its parent question. The three consumable tips are optional, are not subscriptions, and unlock no content. This walkthrough and the tip screenshots use the iOS Simulator with Xcode local StoreKit testing. The tip menu appears around 00:47. Please test the submitted build with the App Store Connect products.

These are reviewer-only materials. For the public App Store product-page preview, use the separate gameplay video under `store/app-preview/`.
