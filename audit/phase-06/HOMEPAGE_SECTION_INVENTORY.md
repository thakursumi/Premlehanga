# Phase 06 — Homepage Section Inventory

All 11 rendered bands inside `HomePage.jsx` + `SiteLayout.jsx`, ordered top-to-bottom. Every section serves a distinct discovery, editorial, media, or conversion purpose without duplicating claims or fabricating business details.

| Band | Anchor / Class | Eyebrow | Heading (`<h1>`/`<h2>`/`<h3>`) | Purpose | Primary Destination / Action | Data Source |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | `.hero-stage` | Campaign 01–04 | `<h1>` Where every bride begins her story. *(cycles 4 slides)* | First-impression editorial campaign & navigation | `/collections`, `/contact`, 4 slide tabs | `src/data/heroCampaigns.js` |
| 02 | `#world` `.home-section--ivory` | The collection edit | `<h2>` An invitation to celebrate. | 4-column balanced collection discovery | `/collections`, 4 `/collections/:slug` cards | `src/data/collections.js` |
| 03 | `.featured-section.home-section--parchment` | Featured creations | `<h2>` A glimpse of what could be. | Balanced horizontal slider displaying all `5` illustrative designs with wishlist toggles (`05 ILLUSTRATIVE LOOKS`) | `/collections`, 5 `/product/:slug` cards, wishlist toggle | `src/data/products.js` |
| 04 | `.home-section--wine` | The bridal edit | `<h2>` For the bride who dreams in grandeur. | Signature bridal editorial statement with champagne offset hairline frame | `/collections/bridal-lehengas` | `generatedImages['bridal-edit-ivory']` |
| 05 | `.home-section--white` | Explore by occasion | `<h2>` Dressing for every moment. | Typographic 4-row ledger mapping occasions to verified collection routes (avoids repeated photography) | 4 `/collections/:slug` rows | `occasionRoutes` in `HomePage.jsx` |
| 06 | `.home-section--ivory` | Texture & detail | `<h2>` Every surface holds a mood. | Macro textile/embroidery storytelling + 3 aesthetic pillars (zero fabricated artisan claims) | `/our-story` | `generatedImages['story-zardozi-macro']` |
| 07 | `.lookbook-section.home-section--parchment` | The Prem edit | `<h2>` The collection, in motion. | 3 real studio reels (`videoClips[0, 3, 4]`), `preload="none"`, single active playback | `/lookbook` | `src/data/videos.js` |
| 08 | `#appointment` `.home-section--burgundy` | Private viewing | `<h2>` Your dream ensemble awaits. | 3-step transparent enquiry prep + validated `<EnquiryForm compact />` (no auto-booking claimed) | Local note copy + Instagram DM link | `EnquiryForm.jsx` + `src/data/brand.js` |
| 09 | `.home-section--white` | The world of Prem | `<h2>` Crafted for moments that last forever. | Concise concept brand introduction with zero invented history/founders/awards | `/our-story` | `generatedImages['editorial-world-drape']` |
| 10 | `.home-section--ivory` | Instagram journal / Visit by arrangement | `<h3>` Follow the elegance. / Come closer to the occasion. | Honest outbound `@premlehangastudio` card + visit enquiry card (no scraped/fake feed) | `brand.instagramUrl`, `/contact` | `src/data/brand.js` |
| 11 | `.site-footer` | Footer links | — | Global navigation, collections, Instagram, wishlist, concept disclosure | All core routes | `SiteLayout.jsx` + `src/data/brand.js` |

## Heading Hierarchy
- Exactly **1** `<h1>` on initial render (active slide inside `HeroCampaign`).
- Logical `<h2>` for major bands (`02`–`09`), `<h3>` for nested card/row/connect headings.
- Zero skipped heading levels.

## Authenticity & Disclosure Guardrails
- No invented prices (all cards display `Price on Enquiry`).
- No fabricated testimonials, ratings, followers, Instagram feed posts, studio addresses, founding years, awards, or workshop/artisan claims.
- Clear concept disclosures appear on Collection Discovery, Featured Creations, Bridal Editorial, Craftsmanship Macro, Lookbook Preview, Viewing Form, Brand Intro, Connect Panel, and Footer.
