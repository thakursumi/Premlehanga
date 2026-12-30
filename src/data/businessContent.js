/**
 * Centralized truthful FAQ and Policy Draft definitions (Phase 16).
 *
 * Rules:
 * - Zero fabricated phone numbers, addresses, fees, refund terms, shipping timelines, or jurisdictions.
 * - Reflects actual implemented application architecture (SQLite bookings, localStorage wishlist,
 *   Pending-until-confirmed lifecycle, zero marketing cookies).
 * - Clearly marks legal/policy text as draft awaiting studio owner & qualified legal review.
 */

export const FAQ_CATEGORIES = [
  'Visiting the studio',
  'Appointments',
  'Collection discovery',
  'Product enquiries',
  'Sizing',
  'Cancellation and rescheduling',
  'Customer support',
  'Privacy',
]

export const DEFAULT_FAQS = [
  {
    id: 'visit-details',
    category: 'Visiting the studio',
    question: 'Where is Prem Lehanga Studio located and what are the opening hours?',
    answer: 'Physical studio address details and confirmed opening hours are not yet published in this preview. Please connect directly through the official Instagram profile (@premlehangastudio) or submit a private viewing request on our Contact page to confirm location and timing before visiting.',
  },
  {
    id: 'appt-status',
    category: 'Appointments',
    question: 'Is my appointment confirmed immediately when I submit the form?',
    answer: 'No. Every request submitted through the website is saved securely with status Pending and assigned a unique booking reference. An appointment is only confirmed after Prem Lehanga Studio reviews and approves the date and time.',
  },
  {
    id: 'appt-slots',
    category: 'Appointments',
    question: 'Why do I see a preferred date field instead of live time slots?',
    answer: 'Live time-slot selection stays intentionally disabled until the studio formally confirms working hours, consultation duration, and capacity rules. You can submit your preferred date today and the studio will confirm timing directly.',
  },
  {
    id: 'collection-preview',
    category: 'Collection discovery',
    question: 'Are the photographs and titles on this website verified studio inventory?',
    answer: 'This website includes illustrative collection groupings and editorial concept imagery alongside user-supplied studio video reels. Availability, exact fabrics, embroidery details, and pricing should always be confirmed directly with Prem Lehanga Studio.',
  },
  {
    id: 'product-enquire',
    category: 'Product enquiries',
    question: 'How do I enquire about a specific design or my shortlisted designs?',
    answer: 'Open any design page and choose Private Viewing to prefill the Contact form, or save multiple pieces to your Wishlist and select Continue to Private Viewing. You can also copy the prepared enquiry note to share via Instagram.',
  },
  {
    id: 'online-checkout',
    category: 'Product enquiries',
    question: 'Can I place an online order or pay through this website?',
    answer: 'No. This platform is currently a bridal catalogue discovery and private viewing request experience. Online checkout, payment collection, and automated shipping are not active on this website.',
  },
  {
    id: 'sizing-custom',
    category: 'Sizing',
    question: 'Do you publish size charts, alteration services, or customisation timelines?',
    answer: 'Standard measurement charts, alteration fees, customisation terms, and delivery timelines are awaiting confirmation from Prem Lehanga Studio. We do not display placeholder measurements or unconfirmed service promises — please ask directly during your enquiry.',
  },
  {
    id: 'cancel-reschedule',
    category: 'Cancellation and rescheduling',
    question: 'How can I check status, reschedule, or cancel a viewing request?',
    answer: 'Scroll to the Request Lookup section on the Contact page and enter your booking reference along with either your private lookup token or the phone number used on your request. Pending, Confirmed, and Rescheduled requests may be updated or cancelled directly online.',
  },
  {
    id: 'cancel-fees',
    category: 'Cancellation and rescheduling',
    question: 'Are there any cancellation or rescheduling fees?',
    answer: 'No cancellation or booking fee rules are configured on this website. Any future booking policy terms will be published here only after formal review and approval by Prem Lehanga Studio.',
  },
  {
    id: 'support-channel',
    category: 'Customer support',
    question: 'How can I reach the studio if I have a question?',
    answer: 'The verified public contact channel currently available is Instagram (@premlehangastudio), alongside the viewing request form on our Contact page. Additional phone, email, or WhatsApp channels will appear here once verified and enabled by the studio owner.',
  },
  {
    id: 'privacy-wishlist',
    category: 'Privacy',
    question: 'Where are my saved wishlist designs stored?',
    answer: 'Your wishlist is stored locally in your own browser storage (localStorage) — never on a public account or shared server profile. Clearing your browser data will remove saved designs.',
  },
  {
    id: 'privacy-cookies',
    category: 'Privacy',
    question: 'Does this website use advertising or analytics tracking cookies?',
    answer: 'No advertising pixels, analytics cookies, or third-party tracking scripts are active on this website. See our Privacy Policy draft for exact technical details on browser storage and appointment records.',
  },
]

export const POLICY_DOCUMENTS = {
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    eyebrow: 'Policy Draft · Owner & Legal Review Required',
    summary: 'Plain-language summary of how this Prem Lehanga Studio website actually collects, stores, and handles data.',
    disclaimer: 'Draft notice: This document accurately reflects the current technical implementation but has not yet been reviewed by qualified legal counsel. Legal entity details, retention commitments, and formal privacy contact information require confirmation by Prem Lehanga Studio prior to public launch.',
    sections: [
      {
        heading: '1. Information collected through appointments & enquiries',
        body: [
          'When you submit a private viewing request, the website stores your full name, phone number (raw and normalized), optional email address, preferred date (and time slot when enabled), occasion, optional collection/design references, optional studio note, and whether you opted in to optional future updates.',
          'Optional marketing/update consent is unchecked by default. Submitting a viewing request does not enroll you in promotional messaging.',
        ],
      },
      {
        heading: '2. Browser storage (no advertising cookies)',
        body: [
          'Public storefront pages do not load third-party analytics, ad pixels, or cross-site tracking cookies.',
          'Only functional browser storage is used on the public site: `localStorage` for your saved Wishlist (`prem-lehanga-studio-wishlist`) and recently viewed design slugs, plus `sessionStorage` to skip repeating the short intro transition within the same tab.',
          'Staff accessing the separate `/admin` console receive an `HttpOnly`, `SameSite=Lax` session cookie (`pls_admin_session`) strictly for authentication. This cookie is never set for ordinary storefront visitors.',
        ],
      },
      {
        heading: '3. Database, media, and hosting',
        body: [
          'In the current local/development architecture, appointment requests, enquiries, admin audit logs, and uploaded media references are persisted in a local SQLite database (`data/prem-appointments.sqlite`). Uploaded images reside on local disk.',
          'Before public serverless production launch, persistent storage must be migrated to a managed database and cloud object storage provider, at which point this section should be updated with the exact named vendors and regions.',
        ],
      },
      {
        heading: '4. Email & WhatsApp integrations',
        body: [
          'The codebase supports transactional email via Resend and template-based messaging via Meta WhatsApp Business Cloud API. Neither provider is currently active/operational in this preview environment.',
          'When authorized and configured by the studio owner, customer phone numbers or email addresses will be transmitted solely to deliver transactional booking acknowledgements, confirmations, reschedules, cancellations, and scheduled reminders.',
        ],
      },
      {
        heading: '5. Security, masking, and retention',
        body: [
          'Public appointment lookups require both the booking reference and either the private lookup token (stored SHA-256 hashed) or the exact phone number used on the request. Displayed phone numbers are masked on receipts and non-owner admin views.',
          'A default configurable retention setting (`180` days) exists in notification settings, though automated deletion policies and formal statutory retention schedules must be finalized by the studio owner with legal counsel.',
        ],
      },
      {
        heading: '6. Your requests & unresolved details',
        body: [
          'You may inspect, reschedule, or cancel an eligible appointment request directly via the Contact page lookup tool.',
          'To request correction or deletion of stored personal information, please contact Prem Lehanga Studio via its official Instagram profile (@premlehangastudio) until a dedicated verified privacy email address and legal entity contact are published here.',
        ],
      },
    ],
  },
  'terms-and-conditions': {
    slug: 'terms-and-conditions',
    title: 'Terms & Conditions',
    eyebrow: 'Policy Draft · Owner & Legal Review Required',
    summary: 'Proposed website terms aligned strictly to a bridal catalogue and private viewing request platform — no online sales terms invented.',
    disclaimer: 'Draft notice: Governing law, jurisdiction, registered business entity name, and formal dispute terms are intentionally left unspecified until approved by Prem Lehanga Studio and qualified legal counsel.',
    sections: [
      {
        heading: '1. Purpose of this website',
        body: [
          'This website functions as a digital lookbook, collection preview, wishlist shortlist, and private viewing request platform for Prem Lehanga Studio.',
          'It does not currently process online payments, bind commercial purchase orders, or offer e-commerce checkout, shipping, or return transactions.',
        ],
      },
      {
        heading: '2. Illustrative content versus verified information',
        body: [
          'Editorial concept photography, illustrative collection groupings, and descriptive product titles are clearly marked where they await final studio verification. They are not guaranteed inventory or SKU commitments.',
          'Availability, pricing (displayed as “Price on Enquiry” unless explicitly verified by the studio), fabrics, sizing, customisation options, and timelines must be confirmed directly with Prem Lehanga Studio.',
        ],
      },
      {
        heading: '3. Appointment requests are not confirmed bookings',
        body: [
          'Submitting a viewing request generates a unique booking reference with status Pending. It creates no obligation on either party and does not guarantee studio availability until confirmed directly by Prem Lehanga Studio.',
        ],
      },
      {
        heading: '4. Acceptable use & customer responsibilities',
        body: [
          'Visitors agree to provide accurate contact information when submitting viewing requests and not to submit automated spam, abusive input, or unauthorized requests targeting administrative APIs.',
        ],
      },
      {
        heading: '5. Intellectual property',
        body: [
          'The Prem Lehanga Studio name, authorized logo mark, supplied studio video reels, and original editorial/interface assets remain protected and may not be reused, redistributed, or scraped without written permission.',
        ],
      },
      {
        heading: '6. Details awaiting owner confirmation',
        body: [
          'Registered business entity name, physical studio address, official email/telephone contact, governing law/jurisdiction, and any future commercial terms of sale will be inserted here once approved by the studio owner.',
        ],
      },
    ],
  },
  'appointment-policy': {
    slug: 'appointment-policy',
    title: 'Appointment Policy',
    eyebrow: 'Aligned to Live Booking System · Owner Review Pending',
    summary: 'How private viewing requests, status transitions, reminders, rescheduling, and cancellations work in the current system.',
    disclaimer: 'Draft notice: No cancellation fees, deposits, or refund penalties exist on this website. Any future commercial booking rules require explicit owner confirmation before publication.',
    sections: [
      {
        heading: '1. Submitting a request',
        body: [
          'Complete the viewing request form on the Contact page or homepage with your name, valid phone number, optional email, preferred date, occasion, and optional collection or shortlisted designs.',
          'Each successful submission returns a unique booking reference (format `PLS-YYYYMMDD-XXXXXX`) and a private lookup token. All new requests start with status **Pending**.',
        ],
      },
      {
        heading: '2. Preferred-date mode versus live time slots',
        body: [
          'Until Prem Lehanga Studio confirms official opening hours, consultation duration, and capacity rules, the website operates in preferred-date request mode and asks the studio to confirm timing directly.',
          'Once live slots are enabled in Admin settings, capacity limits are enforced atomically in the database to prevent double-booking.',
        ],
      },
      {
        heading: '3. Status lifecycle',
        body: [
          'Appointments move through verified states: `Pending` → `Confirmed` / `Rescheduled` / `Cancelled` → `Completed` / `No Show`. Only authorized studio personnel can mark an appointment `Confirmed`, `Completed`, or `No Show`.',
        ],
      },
      {
        heading: '4. Checking status, rescheduling, and cancelling',
        body: [
          'Use the Request Lookup tool on the Contact page with your booking reference and either your private lookup token or phone number.',
          'Requests in `Pending`, `Confirmed`, or `Rescheduled` state can be rescheduled to an available future date or cancelled online. Terminal states (`Cancelled`, `Completed`, `No Show`) cannot be modified.',
        ],
      },
      {
        heading: '5. Reminders & notifications',
        body: [
          'When Email (Resend) or WhatsApp Business Cloud API providers are configured and verified, reminders are scheduled only for eligible Confirmed appointments (default 24 hours ahead in the studio timezone).',
          'Rescheduling cancels outdated reminders automatically, and cancellation stops all future reminders.',
        ],
      },
      {
        heading: '6. Deposits, fees, and unresolved items',
        body: [
          'No deposits, booking fees, or no-show penalties are collected or enforced by this website. Exact late-arrival grace periods, guest limits, and showroom arrival instructions await confirmation by Prem Lehanga Studio.',
        ],
      },
    ],
  },
}
