# Phase 07 — Collection Pages Responsiveness Report

Tested in **Playwright Chromium** across **5 primary collection routes × 13 widths = 65 matrix checks** (`320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440, 1920, 2560` px).  
*Physical iOS, Android, Safari/WebKit, and Firefox devices were not tested in this environment.*

## 1. Overflow Matrix (`5 Routes × 13 Widths`)
| Route | Overflow Widths | `320px` H | `390px` H | `768px` H | `1440px` H | `2560px` H |
| --- | --- | --- | --- | --- | --- | --- |
| `/collections` | **`[]` (0/13)** | `5,502px` | `5,832px` | `3,192px` | `3,200px` | `3,551px` |
| `/collections/bridal-lehengas` | **`[]` (0/13)** | `3,685px` | `3,609px` | `2,737px` | `2,429px` | `2,429px` |
| `/collections/wedding-couture` | **`[]` (0/13)** | `3,633px` | `3,615px` | `2,737px` | `2,429px` | `2,429px` |
| `/collections/reception-edits` | **`[]` (0/13)** | `4,038px` | `4,116px` | `2,647px` | `2,461px` | `2,636px` |
| `/collections/sarees-occasion-wear` | **`[]` (0/13)** | `3,657px` | `3,558px` | `2,737px` | `2,429px` | `2,429px` |

## 2. Desktop Hero & Catalogue Entry Metrics (`1440×900`)
| Route | Hero Bg RGB | Hero Height | `#catalogue` Top | `<h1>` Count | SVG Placeholders | Min Font `<11.5px` |
| --- | --- | --- | --- | --- | --- | --- |
| `/collections` | `rgb(59, 12, 29)` | `583px` | `751px` | `1` | `0` | `[]` |
| `/collections/bridal-lehengas` | `rgb(75, 14, 34)` | `568px` | `736px` | `1` | `0` | `[]` |
| `/collections/wedding-couture` | `rgb(63, 24, 38)` | `568px` | `736px` | `1` | `0` | `[]` |
| `/collections/reception-edits` | `rgb(46, 19, 36)` | `568px` | `736px` | `1` | `0` | `[]` |
| `/collections/sarees-occasion-wear` | `rgb(35, 20, 34)` | `568px` | `736px` | `1` | `0` | `[]` |
| `/collections/unknown-edit` | — | — | — | `1` | `0` | `[]` |

## 3. Visual Inspection Notes (`scratch/p7shots/`)
- **`p7-all-1440.png`**: Header, breadcrumbs, hero copy, complete 2×2 campaign mosaic, unified category tab strip, **and** search/sort/reset toolbar all appear above the `900px` fold.
- **`p7-all-1440-full.png`**: Balanced `3×2` grid (`5` sharp cards + Warm White companion tile in slot 6).
- **`p7-reception-1440-full.png`**: Balanced `3`-column row (`2` reception cards + `Composed for the evening.` companion tile).
- **`p7-bridal-1440-full.png` & `p7-bridal-390-full.png`**: Clean framed bridal hero, swipeable category bar on mobile, single card + companion guidance card stacked naturally on `390px`.
- **`p7-all-320.png`, `p7-all-390.png`, `p7-all-768.png`, `p7-all-2560.png`**: Zero overflow, zero overlap, clean wrapping, readable `>=12px` labels and `16px` search inputs.
