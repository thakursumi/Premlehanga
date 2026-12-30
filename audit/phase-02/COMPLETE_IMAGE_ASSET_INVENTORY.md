# Complete Image Asset Inventory (Phase 03 Production Spec)

**Phase:** 02 of 20  
**Target Directory Structure:** Organized under existing `public/assets/{brand,hero,collections,products,lookbook,editorial,social}/`  
**Note:** All conceptual generated assets must carry concept/illustrative disclosures until verified by Prem Lehanga Studio.

---

## Master Asset Specification Table

| Asset ID | Category & Placement | Target Path | Aspect Ratio (Desktop / Mobile) | Master Size | Purpose & Composition Brief | Provenance Rule |
| --- | --- | --- | --- | --- | --- | --- |
| `HERO-01` | Homepage Hero Campaign (Slide 1 — Bridal) | `public/assets/hero/hero-bridal-campaign.*` | `3:4` split or `16:9` / `4:5` mobile | `3200×2133` / `1440×1800` | Regal bride in deep crimson/burgundy embroidered lehenga inside a warm limewashed ivory archway; warm directional light, generous headroom | Concept visual until studio photo supplied |
| `HERO-02` | Homepage Hero Campaign (Slide 2 — Couture) | `public/assets/hero/hero-couture-ivory.*` | `16:9` / `4:5` mobile | `3200×1800` / `1440×1800` | Ivory and champagne zari bridal ensemble, serene courtyard shadows, editorial poised gaze | Concept visual |
| `HERO-03` | Homepage Hero Campaign (Slide 3 — Reception) | `public/assets/hero/hero-reception-evening.*` | `16:9` / `4:5` mobile | `3200×1800` / `1440×1800` | Soft rose-gold / dusty blush evening silhouette illuminated by warm candlelit ambiance | Concept visual |
| `HERO-04` | Existing User-Supplied Portrait (Retained) | `public/assets/hero/prem-studio-pair.jpg` | `3:4` (`1149×1532`) | Existing | Retain original supplied portrait; verify official account provenance with studio | Existing supplied |
| `COL-01` | Collection Banner — Bridal Lehengas | `public/assets/collections/bridal-lehengas-banner.*` | `16:9` / `4:5` mobile | `2880×1620` / `1200×1500` | Full-flare crimson bridal lehenga, heritage arch framing, clean space for overlaid title | Concept visual |
| `COL-02` | Collection Banner — Wedding Couture | `public/assets/collections/wedding-couture-banner.*` | `16:9` / `4:5` mobile | `2880×1620` / `1200×1500` | Sculptural ivory & antique gold ceremonial drape in soft morning daylight | Concept visual |
| `COL-03` | Collection Banner — Reception Edits | `public/assets/collections/reception-edits-banner.*` | `16:9` / `4:5` mobile | `2880×1620` / `1200×1500` | Champagne blush & rose metallic evening couture against warm dark walnut/burgundy tone | Concept visual |
| `COL-04` | Collection Banner — Sarees & Occasion Wear | `public/assets/collections/sarees-occasion-banner.*` | `16:9` / `4:5` mobile | `2880×1620` / `1200×1500` | Obsidian/midnight or jewel-toned embroidered drape saree with warm rim light | Concept visual |
| `COL-CARD-01..04` | Homepage Collection Mosaic Cards (×4) | `public/assets/collections/card-*.{avif,webp,jpg}` | `3:4` | `1600×2133` | Distinct vertical editorial portrait for each collection (no reuse with product cards!) | Concept / studio |
| `PROD-01..05-MAIN` | Product Card & Detail Primary (×5 designs) | `public/assets/products/{slug}-01.*` | `3:4` (`0.73–0.80`) | `1800×2400` | Clean head-to-hem studio portrait on warm ivory/plaster neutral backdrop | Concept / verified SKU |
| `PROD-01..05-ALT` | Product Detail Secondary Angles (back/drape/twirl) | `public/assets/products/{slug}-02.*`, `-03.*` | `3:4` | `1800×2400` | Back blouse detail, veil/dupatta drape movement, seated silhouette (enables real multi-image gallery!) | Concept / verified SKU |
| `PROD-01..05-MACRO` | Product Detail Embroidery Close-Up (×5) | `public/assets/products/{slug}-macro.*` | `4:5` / `1:1` | `1800×1800` | Tight macro frame of border embroidery, threadwork, beads, and silk weave | Concept / verified SKU |
| `CRAFT-01` | Editorial Story — World of Prem Main | `public/assets/editorial/world-atelier-drape.*` | `4:5` | `1800×2250` | Sculptural drape over sandstone/plaster column with gentle afternoon shadow | Concept visual |
| `CRAFT-02` | Editorial Story — Craftsmanship Hands | `public/assets/editorial/craft-embroidery-hands.*` | `4:3` / `4:5` mobile | `2400×1800` | Respectful close-up of generic artisan hands doing zardozi/aari embroidery on wooden adda frame (no fake named artisan) | Concept visual |
| `CRAFT-03` | Fabric Texture Macro — Silk & Zari | `public/assets/editorial/texture-raw-silk-zari.*` | `4:5` | `1800×2250` | Close-up raw burgundy silk and antique gold zari border folds | Concept visual |
| `CRAFT-04` | Fabric Texture Macro — Ivory Organza | `public/assets/editorial/texture-ivory-organza.*` | `4:5` | `1800×2250` | Translucent ivory organza dupatta edge catching golden backlight | Concept visual |
| `LIFESTYLE-01` | Studio Lifestyle Mood (Non-Claiming) | `public/assets/editorial/studio-fabric-swatch-table.*` | `3:2` | `2400×1600` | Overhead still-life of burgundy/champagne fabric swatches, brass scissors, zari spools on warm stone (not represented as real store interior!) | Concept visual |
| `LOOK-COVER-01` | Lookbook Hero Cover | `public/assets/lookbook/lookbook-cover.*` | `16:9` / `4:5` mobile | `3200×1800` / `1440×1800` | Atmospheric wide editorial bridal tableau framing movement of sheer dupatta | Concept visual |
| `LOOK-FRAME-01..05` | Lookbook Still Posters (Retain existing 5 reels) | `public/assets/video/prem-reel-0{1..5}-poster.jpg` | `9:16` (`640×1138`) | Existing | Existing extracted video posters; optionally enhance HD stills later | Existing supplied |
| `APPT-BG-01` | Private Viewing / Appointment Section Backdrop | `public/assets/editorial/appointment-velvet-drape.*` | `16:9` | `2880×1620` | Subtle deep burgundy velvet fold texture at low contrast for form background depth | Concept visual |
| `CONTACT-01` | Contact Page Editorial Banner | `public/assets/editorial/contact-invitation-stilllife.*` | `16:9` / `4:5` mobile | `2880×1620` / `1440×1800` | Warm ivory envelope, champagne silk ribbon, and marigold/rose petal minimal still-life | Concept visual |
| `STORY-01` | Our Story Hero Visual | `public/assets/editorial/story-bridal-silhouette.*` | `4:5` | `2000×2500` | Timeless back-profile bridal veil silhouette in arched golden light | Concept visual |
| `STORY-02` | Our Story Secondary Pair Visual | `public/assets/editorial/story-palette-detail.*` | `4:5` | `2000×2500` | Layered burgundy, blush, and champagne brocade folds | Concept visual |
| `FOOTER-TEX-01` | Optional Footer Subtle Texture | `public/assets/brand/footer-weave-texture.svg` | Seamless tile | Vector | Ultra-subtle geometric jaali/weave SVG at `3%` opacity on `#2A0714` | Original SVG |
| `OG-01` | Social Sharing / Open Graph Card | `public/assets/social/og-prem-couture.jpg` | `1.91:1` | `1200×630` | Clean Royal Burgundy × Champagne framed campaign preview with Prem Lehanga Studio wordmark | Concept / final on launch |
| `BRAND-01` | Approved Transparent/Vector Logo | `public/assets/brand/prem-logo-master.svg` | `1:1` / Horizontal | Vector | **Client-supplied master vector mark** harmonizing with Burgundy & Ivory | **Requires client supply** |

**Total Planned Unique Visual Slots:** ~35 distinct master assets (eliminating the current 16-slot / 6-image homepage repetition!).

---

## Replacement Priority Order for Phase 03

1. **Priority 1 (Immediate visual transformation):** `HERO-01`, `COL-CARD-01..04`, `PROD-01..05-MAIN`, `CRAFT-01`
2. **Priority 2 (Depth & Storytelling):** `PROD-01..05-ALT`/`MACRO`, `COL-01..04` banners, `STORY-01..02`, `CRAFT-02..04`
3. **Priority 3 (Refinement & Social):** `LOOK-COVER-01`, `APPT-BG-01`, `CONTACT-01`, `OG-01`, `FOOTER-TEX-01`
4. **External Dependency:** `BRAND-01` (master logo) & real verified product photography from Prem Lehanga Studio.
