# Create the three Apple tips

In App Store Connect, open **corre, robby, corre**. In the sidebar, select
**Monetization → In-App Purchases → +**. Create each of these as **Consumable**.
The Product IDs must match exactly; the app already uses these IDs.

| Reference name / English display name | Product ID | Proposed US price |
| --- | --- | --- |
| Small tip | `com.mindlesspawn.correrobbycorre.tip.small` | $0.99 |
| Medium tip | `com.mindlesspawn.correrobbycorre.tip.medium` | $2.99 |
| Large tip | `com.mindlesspawn.correrobbycorre.tip.large` | $4.99 |

After creating each product:

1. Under **Price Schedule**, choose the price. If using the United States as the
   base country, use the USD amount above. Review Apple's suggested local prices,
   including Mexico. The app displays Apple's localized price automatically.
2. Set **Availability** for the countries where you want to offer tips, matching
   the game's distribution plan (United States, Mexico and your selected European
   countries).
3. Add **English (U.S.)** localization. Use the display name from the table and
   this description: **Optional support. No content unlocked.**
4. Add **Spanish (Mexico)** localization. The names are **Propina pequeña**,
   **Propina mediana**, and **Propina grande**. For each description use:
   **Apoyo opcional. No desbloquea contenido.**
5. Under **Review Information**, add the corresponding review screenshot. Add
   the review note below and save.

Review note:

> Optional one-time tip; no subscription and no content or feature unlock.
> On Home, open Settings and answer the typed grown-up question. Expand
> Language, sound & more, choose Support the game, and answer the second
> parent question to see the three tips.
> The attached screenshot was captured from the iOS app using the iPhone
> Simulator and Xcode's local StoreKit testing, with the proposed US price.

The local review captures do not register these products or verify the App Store
Connect catalog. Confirm that the actual prices match before attaching them;
recapture if the prices change. Test the signed build with the real sandbox
products before submission.

For the first version that offers tips, submit the three tips together with that
app version. A free release can launch without tips first: hide the Support entry
in that build and leave the products out of its submission. The saved products
can remain drafts until a later update. Creating or saving a tip alone does not
submit it to Apple. The optional promotional image is separate from the required
review screenshot.

The captured screenshots and access walkthrough are in [review/](review/README.md).
The screenshots each show the same real menu containing all three tip prices;
the walkthrough shows how to reach it. Neither proves a completed purchase.

If App Store Connect says **Unable to Add for Review**:

- **You must add at least one in-app purchase localization:** open that tip's
  **App Store Localizations** section, click **+**, and add English (U.S.) using
  its display name and description above. This is separate from the app listing's
  languages and from the internal reference name. Save the localization.
- **You must add a Review Information screenshot:** upload the actual in-app
  screenshot in that tip's **Review Information** section, then save the tip.
  Repeat for all three products. A promotional image does not fill this field.

The same three Product IDs serve the United States and Mexico. Use the United
States as the pricing base and review Apple's generated Mexican-peso prices;
separate products for each country are unnecessary. Language localizations and
country availability are separate settings.

Apple's instructions:

- [Create a consumable In-App Purchase](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/create-consumable-or-non-consumable-in-app-purchases/)
- [In-App Purchase fields and limits](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/)
- [Submit an In-App Purchase](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/)
