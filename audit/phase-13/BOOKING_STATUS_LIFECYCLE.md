# Phase 13 — Booking Status Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Pending: Public POST /api/appointments
  Pending --> Confirmed: Admin approval
  Pending --> Rescheduled: Customer / Admin reschedule
  Pending --> Cancelled: Customer / Admin cancel
  Confirmed --> Rescheduled: Customer / Admin reschedule
  Confirmed --> Cancelled: Customer / Admin cancel
  Confirmed --> Completed: Admin post-visit
  Confirmed --> NoShow: Admin post-visit
  Rescheduled --> Confirmed: Admin re-confirm
  Rescheduled --> Rescheduled: Further reschedule
  Rescheduled --> Cancelled: Customer / Admin cancel
  Rescheduled --> Completed: Admin post-visit
  Rescheduled --> NoShow: Admin post-visit
  Cancelled --> [*]
  Completed --> [*]
  NoShow --> [*]
```

- Every public submission defaults strictly to **`Pending`**.
- Customer acknowledgement reads **"Your appointment request has been received."** and explicitly notes it is not confirmed.
- Terminal states (`Cancelled`, `Completed`, `No Show`) reject further transitions with **`409 Conflict`**.
- Every transition writes an immutable audit row to `appointment_status_history`.
