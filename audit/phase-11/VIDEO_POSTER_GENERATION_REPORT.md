# Phase 11 — Video Poster Generation Report

## Verification & Authenticity Decision
- Inspected all 5 existing posters directly in `public/assets/video/`:
  - `prem-reel-01-poster.jpg`: `640×1138` (`142.0 KiB`, JPEG `9:16`)
  - `prem-reel-02-poster.jpg`: `640×1138` (`105.7 KiB`, JPEG `9:16`)
  - `prem-reel-03-poster.jpg`: `640×1138` (`115.7 KiB`, JPEG `9:16`)
  - `prem-reel-04-poster.jpg`: `640×1138` (`112.2 KiB`, JPEG `9:16`)
  - `prem-reel-05-poster.jpg`: `640×1138` (`54.3 KiB`, JPEG `9:16`)
- **0 new AI posters were generated** — deliberately! Replacing real studio-footage thumbnails with unrelated AI garments would mislead visitors, and Phase 03 upstream `image-generator` remains quota-blocked (`HTTP 429`). Every poster accurately depicts its corresponding authorized video in native `9:16` portrait framing with clean file sizes (`54–142 KiB`).
- No `ffmpeg`/`ffprobe` binary is installed in this environment, so fresh frame extraction was not performed.
