# 05 — Appointment Concurrency & Idempotency Report — Prem Lehanga Studio (Phase 19)

- **Idempotent Race Test (`tests/phase19Contracts.test.mjs`):** `3` simultaneous `POST /api/appointments` requests sharing the same `Idempotency-Key` resolved to `[200, 200, 201]` with exactly **`1`** persisted row in SQLite.
- **Atomic Slot Capacity Race (`tests/bookingApi.test.mjs`):** `2` simultaneous requests for the same `slotCapacity = 1` slot resolved to `[201, 409]` (`code: "SLOT_FULL"`), zero overbooking.
- **Notification Worker Race (`tests/notifications.test.mjs`):** `2` concurrent `processDueNotifications()` runs over `3` jobs claimed and accepted each job exactly once (`w1.accepted + w2.accepted === 3`), plus stale lease recovery (`> 5m`) verified.
- **Status Machine Guard:** Invalid transitions (`Pending → Completed`, `Completed → Pending`, cancelling `Cancelled`) consistently rejected with **HTTP 409**.
