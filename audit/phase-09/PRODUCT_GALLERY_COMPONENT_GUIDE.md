# Phase 09 — Product Gallery & Lightbox Component Guide

## 1. `src/components/product/ProductGallery.jsx`
- **Props:** `{ product, images, activeIndex, onChangeIndex, onOpenLightbox }`
- **Single-image mode (`images.length === 1`):** hides prev/next buttons and hides thumbnail strip; displays `01 / 01` beside honest media disclosure (`Editorial concept portrait awaiting studio photography` or `Single supplied video frame in this preview`).
- **Multi-image mode (`images.length > 1`):** automatically reveals `.pd-gallery__arrows`, `.pd-gallery__thumbs` with `aria-pressed` active border indicator, touch swipe (`|dx| > 48px`), and keyboard `ArrowLeft`/`ArrowRight` navigation.
- **Desktop pointer zoom:** subtle `1.38×` transform with `--zoom-origin` mouse tracking (`@media (hover: hover) and (pointer: fine)` only — never exaggerates resolution). Clicking/tapping opens fullscreen `Lightbox`.
- **Loading & sharpness:** primary image renders with `loading="eager"`, `fetchPriority="high"`, intrinsic `width`/`height` (zero CLS), and `<picture>` AVIF/WebP/JPEG (`864w` AVIF delivering `691×921 → 624×832` on `1440px` desktop).

## 2. `src/components/Lightbox.jsx` (`PLS-023` Closed)
- `role="dialog"`, `aria-modal="true"`, `aria-label="Lookbook image preview"`.
- Initial focus placed on `Close image preview` button.
- Tab / Shift+Tab focus trap stays inside active modal controls.
- `document.body.classList.add('has-modal')` locks background scroll.
- `Escape` & backdrop click dismiss dialog and restore focus cleanly via `returnFocusRef` to the opening trigger button.
- Single-image items hide prev/next arrows and ignore `ArrowLeft`/`ArrowRight`.
