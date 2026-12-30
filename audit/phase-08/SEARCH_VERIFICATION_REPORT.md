# Phase 08 — Smart Search Verification Report

Shared local engine (`matchesSmartSearch` in `src/utils/catalogue.js`) powers **both** `SearchOverlay.jsx` (header) and `CollectionsPage.jsx` (catalogue toolbar) — zero external search APIs or paid services.

## 1. Matching Strategy
1. Empty/whitespace-only query returns all items on catalogue page (and accessible alert on header submit).
2. Raw case-insensitive substring check across `title`, `category`, and `description` runs first.
3. Special regex/wildcard characters (`[ ] ( ) { } * + ? ^ $ \ |`) that fail literal match return **`false`** immediately — preventing malformed syntax like `[a](b).*` from degrading into single-letter tokens (`"a"` and `"b"`).
4. Normalized corpus check includes verified future attributes (`colors`, `occasion`, `fabric`, `embroidery`, `sizes`).
5. **Bounded Damerau-Levenshtein (OSA) edit distance** matches minor typos and adjacent transpositions:
   - Tokens `>= 4` chars: distance `<= 1` (e.g., `lehanga` → `Lehenga`, `birdal` → `Bridal`, `Roze` → `Rose`).
   - Tokens `>= 7` chars: distance `<= 2`.

## 2. Two Real Bugs Caught & Fixed by Unit Tests
1. Standard Levenshtein scored adjacent transpositions as 2 edits — upgraded to **Damerau-Levenshtein (OSA)** so adjacent swaps score `1`.
2. `normalizeQueryText('[a](b).*')` stripped punctuation into `'a b'`, causing false-positive matches against prose words containing `'a'` and `'b'`. Added the regex/syntax guard so `[a](b).*` strictly returns `false` unless matched literally.

## 3. Verification Coverage
| Query | Expected | Actual | Suite |
| --- | --- | --- | --- |
| `'  IVORY   '` | Matches `Ivory Embroidered Lehenga` | `true` | Unit + E2E #15 |
| `'lehanga'` | Matches `Ivory Embroidered Lehenga` | `true` | Unit + E2E #20 |
| `'birdal'` | Matches `Crimson Bridal Ensemble` | `true` | Unit |
| `'Roze Gold'` | Matches `Rose Gold Occasion Edit` | `true` | Unit |
| `'[a](b).*'` | No match (safe rejection) | `false` | Unit + E2E #15 |
| `'   '` | Empty alert in overlay / all items in filter | Verified | Unit + E2E #15 |
