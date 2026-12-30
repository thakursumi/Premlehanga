# Phase 11 — Video Playback & Theater Component Guide

## 1. `src/components/VideoGallery.jsx` (Shared Homepage + Lookbook)
- **Single data source:** Reads `videoClips` from `src/data/videos.js` across both `/` (`clips={[0,3,4]}`) and `/lookbook` (all `5`).
- **Lazy by default:** Every `<video>` renders `controls playsInline preload="none"` with authentic matching `poster`. Verified **`initialMp4Count: 0`**.
- **Single-active audio coordination:** `onPlay` pauses every other `<video>` in the gallery instance so simultaneous audio streams cannot occur.
- **Unmount cleanup:** `useEffect` pauses active videos on route navigation so audio never lingers after leaving `/lookbook` or `/`.
- **Error recovery (`PLS-028` closed):** `onError` renders an accessible `role="alert"` fallback panel with **`Retry clip`** (remounts `<video key={retryKey}>`).
- **Optional actions:** `onOpenTheater` pauses inline players before launching theater mode; `onOpenStill` opens the matching poster inside `Lightbox`; `showCollectionLink` displays the illustrative collection link.

## 2. `src/components/lookbook/VideoTheaterModal.jsx`
- Portrait-safe `9:16` framing (`max-height: 68dvh; object-fit: contain`) on a deep burgundy-black backdrop — never stretches portrait reels into landscape boxes.
- Full dialog accessibility (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Tab focus trap, Escape dismiss, body-scroll lock, focus restoration to triggering button).
- Uses `preload="metadata"` only when user opens the modal, plus `onError` + `Retry video` fallback and unmount pause cleanup.
