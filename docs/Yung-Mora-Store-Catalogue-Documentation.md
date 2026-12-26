# Yung Mora Digital Store â€” Store Catalogue Documentation

**Document status:** Phase 1 functional verification completed; documentation prepared.
**Scope:** Public-facing Store Catalogue component and its current integration into the Store page.
**Implementation files:** `src/components/StoreCatalogue.jsx`, `src/components/StoreCatalogue.css`, and `src/pages/Store.jsx`.

---

## 1. Current implementation

The Store Catalogue presents published store products in a searchable, filterable and sortable catalogue.

### Customer-facing capabilities

- Search products by supported product information, including product name, descriptions, category, version and compatibility.
- Filter products by category.
- Sort the catalogue using:
  - Featured first
  - Name A to Z
  - Price Low to High
  - Price High to Low
- View a product's featured label, category, description and version where available.
- Choose from the active licence offers available for a product.
- See the selected offer's price and proceed using the existing checkout or quote action.
- See a clear empty-results message when no product matches the current search/filter combination.
- Use **Show all products** to recover from an empty-results state and reset the catalogue view.

### Current data observed during local verification

The local catalogue displayed one published product:

- **Product:** Golden Horns
- **Category:** Beats & Instrumentals
- **Featured:** Yes
- **Version:** 1.0.0
- **Available offers shown:** Basic, Premium, Professional, Unlimited and Exclusive

The displayed Basic offer price during testing was **â‚¦1.00**. This is recorded as an observed value, not approved as a final public price. Confirm the intended Basic licence price in the store administration before launch.

---

## 2. Customer quick guide

1. Open the Digital Store.
2. Browse the available products, or enter a word or phrase in **Search products**.
3. Use the Category selector to narrow the catalogue.
4. Use Sort to change the display order.
5. Select a licence from the product's licence selector.
6. Review the selected offer and its displayed price/terms.
7. Choose the available purchase or quote action and follow the checkout instructions.

### If no products match

If the catalogue displays **No matching products**, try a different search phrase or change the category filter. Select **Show all products** to return to the full catalogue.

### Important

The products, categories and licence offers shown on the Store page depend on the records published and made active in the store database. An offer should not be treated as available for purchase unless it is presented as an active offer in the catalogue.

---

## 3. Developer notes

### Component contract

`StoreCatalogue` receives these props from `Store.jsx`:

| Prop | Purpose |
|---|---|
| `products` | Product records loaded by the Store page |
| `selectedOffers` | Currently selected licence offer for each product |
| `onOfferChange` | Callback when a customer changes a product's licence |
| `onCheckout` | Callback that hands the selected product/offer to the existing checkout flow |
| `formatPrice` | Existing price-formatting function |

### Data and integration

- `Store.jsx` remains responsible for loading products and their category/licence relationships from Supabase.
- The Store page filters the returned licence records to the active offers used by the catalogue.
- The catalogue owns the presentation controls: search, category selection, sorting and empty-results feedback.
- Checkout remains owned by the existing Store page flow. The catalogue delegates the purchase action through `onCheckout`; it does not replace the Paystack integration or its guest/registered-customer handling.
- The product query includes the `is_featured` and `display_order` fields used by catalogue presentation/order logic.

### Files

- `src/components/StoreCatalogue.jsx` â€” catalogue UI and client-side catalogue state/logic.
- `src/components/StoreCatalogue.css` â€” catalogue layout and responsive styling.
- `src/pages/Store.jsx` â€” product data loading, offer selection and checkout integration.

### Development commands

Run from the project root:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

A successful build ends with a Vite success message. A large JavaScript chunk warning is a performance warning, not by itself a failed build. Investigate code splitting separately; do not suppress the warning as a substitute for measuring bundle performance.

---

## 4. Phase 1 QA record

**Environment:** Local development site at `http://localhost:5173/#/store/`
**Build:** `npm run build` completed successfully. Vite reported 103 modules transformed and completed the build. It also reported a JavaScript chunk larger than 500 kB; this is a follow-up optimization item, not a compilation error.

| Test | Result | Evidence / limitation |
|---|---|---|
| Production build | PASS | Vite build completed successfully. |
| Store page render | PASS | Catalogue controls and Golden Horns product rendered in the browser. |
| Product search | PASS | Searching for Golden Horns returned 1 of 1 products. |
| Category filter | PASS | Selecting Beats & Instrumentals retained Golden Horns and showed 1 of 1 products. |
| Sort control selection | PASS â€” basic interaction | Name A to Z and Price Low to High were selectable. |
| Sort ordering across multiple products | NOT YET VERIFIED | Only one product was published during testing, so relative ordering cannot be demonstrated. |
| No-results state | PASS | A deliberately unmatched search showed 0 of 1 products, the No matching products message and Show all products. |
| Reset from empty state | PASS | Show all products restored Golden Horns and the 1 of 1 count; the user confirmed the search/category reset. |
| Checkout payment completion | NOT PART OF THIS CATALOGUE QA | Catalogue tests did not establish that a live payment can complete. Keep payment-provider verification separate. |
| Mobile layout | NOT YET VERIFIED IN THIS QA PASS | Perform the small-phone responsive check before public release. |

### Phase 1 acceptance decision

The catalogue's observed render, search, category filter, basic sort selection, empty-results feedback and reset behavior passed local checks. The component is ready to proceed to the next development phase in the local project, subject to the outstanding multi-product sort and mobile checks before public release.

Do not describe payment processing, mobile responsiveness or multi-product ordering as fully verified based on this test pass.

---

## 5. Release checklist

Before publishing catalogue changes:

- [ ] Confirm all intended products are published and have the correct category.
- [ ] Confirm each product's active licence offers, prices, terms and availability.
- [ ] Specifically review the observed **â‚¦1.00 Basic** offer price for Golden Horns.
- [ ] Test search with a product name, category term and a term that should return no results.
- [ ] Test each category filter with more than one category/product where available.
- [ ] Verify actual sort ordering with at least two products, including featured and non-featured products and different prices.
- [ ] Test the licence selector and confirm the selected offer passed to checkout is the one displayed.
- [ ] Test checkout separately in the approved payment-provider environment; do not assume catalogue success proves payment success.
- [ ] Check the page on a small phone for readable headings, controls, product details and usable buttons.
- [ ] Check images and page loading performance on a limited connection.
- [ ] Run `npm run build` and resolve compilation errors.
- [ ] Review the Vite bundle-size warning and decide whether code splitting is warranted.
- [ ] Verify the intended Git branch and review the local diff before committing.
- [ ] Obtain explicit approval before pushing or deploying.

---

## 6. Known follow-up work

### Remaining Phase 1 verification

1. Verify sort ordering with multiple published products.
2. Perform responsive QA on a small phone.
3. Confirm catalogue offer prices and terms against the approved store pricing configuration.

### Planned next phase: individual product detail pages

The next planned feature is a dedicated product detail experience. Its design and implementation should be based on the actual product schema and existing Store/checkout flow. Do not claim that detail pages, additional product metadata, previews, downloads or new checkout behavior already exist until implemented and tested.

---

## 7. Documentation maintenance rule

Update this document when catalogue behavior changes. Keep three things aligned:

1. **Customer instructions:** describe only controls and behavior customers can currently use.
2. **Developer notes:** describe the actual component props, data source and integration.
3. **QA/release record:** distinguish tested behavior from pending checks and known limitations.

A planned feature is not a completed feature. A successful local build is not proof of a successful payment or a production deployment.
