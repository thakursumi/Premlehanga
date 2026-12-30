# Phase 13 — Availability Configuration Guide

By default, **`is_live_slots_configured = 0`** (`preferred_date` mode). **No fictional studio working hours or fake available time slots are advertised.**

## Assumption Documented
- Default timezone: **`Asia/Kolkata`** (configurable via `STUDIO_TIMEZONE` env var or `PATCH /api/admin/availability`).

## Enabling Live Time Slots (Once Studio Confirms Real Hours)
Send an authenticated `PATCH /api/admin/availability` request:
```json
{
  "isLiveSlotsConfigured": true,
  "timezone": "Asia/Kolkata",
  "workingDays": [1, 2, 3, 4, 5, 6],
  "openTime": "11:00",
  "closeTime": "19:00",
  "slotIntervalMinutes": 60,
  "durationMinutes": 60,
  "slotCapacity": 2,
  "bufferMinutes": 0,
  "advanceWindowDays": 60,
  "minNoticeHours": 24,
  "pendingReservesCapacity": true,
  "blockedDates": [],
  "holidays": []
}
```
- `pendingReservesCapacity`: When `true` (default), `Pending`, `Confirmed`, and `Rescheduled` requests reserve slot capacity. When `false`, only `Confirmed` and `Rescheduled` reserve capacity.
- When a customer submits an invalid or filled slot, the backend returns `409 SLOT_FULL` plus fresh `updatedAvailability` so the frontend refreshes slots without losing entered customer fields.
