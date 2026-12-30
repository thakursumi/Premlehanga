/**
 * Royal Burgundy × Champagne transactional message template renderer (Phase 15).
 * Produces lightweight responsive HTML email, plain-text fallback, and WhatsApp
 * Cloud API template parameter mappings for all 8 required events.
 *
 * Security & honesty rules:
 * - Escapes all user-supplied fields before inserting into HTML.
 * - Never fabricates studio address, offers, prices, or approved WhatsApp template names.
 * - Distinguishes clearly between "Pending" requests and "Confirmed" appointments.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export const TEMPLATE_INVENTORY = [
  {
    id: 'appointment_request_received',
    label: 'Appointment Request Received',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_REQUEST_RECEIVED',
    description: 'Sent when a viewing request is persisted with status Pending (never claims confirmation).',
  },
  {
    id: 'appointment_confirmed',
    label: 'Appointment Confirmed',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_CONFIRMED',
    description: 'Sent after an authorized admin confirms an appointment with final date/time.',
  },
  {
    id: 'appointment_rescheduled',
    label: 'Appointment Rescheduled',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_RESCHEDULED',
    description: 'Sent when an appointment date/time is rescheduled by customer or studio.',
  },
  {
    id: 'appointment_cancelled',
    label: 'Appointment Cancelled',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_CANCELLED',
    description: 'Sent when an appointment is cancelled; includes reason if provided.',
  },
  {
    id: 'appointment_reminder',
    label: 'Appointment Reminder',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_REMINDER',
    description: 'Scheduled reminder sent before eligible confirmed appointments.',
  },
  {
    id: 'studio_new_appointment',
    label: 'Studio Notification — New Appointment',
    audience: 'studio',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_STUDIO_APPOINTMENT',
    description: 'Operational alert to verified studio recipient(s) when a new request arrives.',
  },
  {
    id: 'studio_new_enquiry',
    label: 'Studio Notification — New Enquiry',
    audience: 'studio',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_STUDIO_ENQUIRY',
    description: 'Operational alert to verified studio recipient(s) when an enquiry is persisted.',
  },
  {
    id: 'enquiry_acknowledgement',
    label: 'Customer Enquiry Acknowledgement',
    audience: 'customer',
    whatsappEnvVar: 'WHATSAPP_TEMPLATE_ENQUIRY_ACK',
    description: 'Sent to a customer when an enquiry with a valid contact is persisted.',
  },
]

const TEMPLATE_BY_ID = new Map(TEMPLATE_INVENTORY.map((t) => [t.id, t]))

export function getTemplateMeta(templateId) {
  return TEMPLATE_BY_ID.get(templateId) || null
}

function wrapEmailLayout({ studioName, eyebrow, headline, intro, detailRows, nextSteps, contactLine }) {
  const rowsHtml = (detailRows || [])
    .filter((r) => r && r.value)
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E4D9CA;color:#73645F;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;width:38%;vertical-align:top;">${escapeHtml(r.label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #E4D9CA;color:#211719;font-size:14px;font-weight:600;vertical-align:top;">${escapeHtml(r.value)}</td>
      </tr>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(headline)}</title></head>
<body style="margin:0;padding:0;background:#FAF5ED;color:#211719;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF5ED;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFCF7;border:1px solid #E4D9CA;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#3B0C1D;padding:24px 28px;border-bottom:2px solid #C8A575;">
              <div style="font-family:Georgia,serif;font-size:20px;letter-spacing:0.14em;color:#FFFCF7;text-transform:uppercase;">${escapeHtml(studioName)}</div>
              <div style="font-size:11px;letter-spacing:0.18em;color:#DFC49C;text-transform:uppercase;margin-top:6px;">${escapeHtml(eyebrow)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:26px;font-weight:400;color:#3B0C1D;line-height:1.2;">${escapeHtml(headline)}</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#211719;">${escapeHtml(intro)}</p>
              ${rowsHtml ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;border-top:1px solid #E4D9CA;">${rowsHtml}</table>` : ''}
              ${nextSteps ? `<p style="margin:0 0 16px;padding:12px 14px;background:#FAF5ED;border-left:3px solid #641C35;font-size:13px;line-height:1.55;color:#211719;">${escapeHtml(nextSteps)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#FAF5ED;border-top:1px solid #E4D9CA;font-size:12px;line-height:1.5;color:#73645F;">
              ${escapeHtml(contactLine)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function buildTextEmail({ studioName, headline, intro, detailRows, nextSteps, contactLine }) {
  const lines = [studioName.toUpperCase(), '', headline, '', intro, '']
  for (const r of detailRows || []) {
    if (r?.value) lines.push(`${r.label}: ${r.value}`)
  }
  if (nextSteps) lines.push('', nextSteps)
  lines.push('', '---', contactLine)
  return lines.join('\n')
}

export function renderEmailTemplate(eventType, data = {}, studio = {}) {
  const studioName = studio.studioName || 'Prem Lehanga Studio'
  const verifiedParts = [
    studio.instagramHandle ? `Instagram: ${studio.instagramHandle}` : null,
    studio.verifiedPhone ? `Phone: ${studio.verifiedPhone}` : null,
    studio.verifiedEmail ? `Email: ${studio.verifiedEmail}` : null,
    studio.verifiedAddress ? `Studio: ${studio.verifiedAddress}` : null,
  ].filter(Boolean)
  const contactLine = verifiedParts.length
    ? verifiedParts.join(' · ')
    : `${studioName} — studio address and phone details are confirmed directly with the studio.`

  const dateLine = data.timeSlot
    ? `${data.preferredDate} at ${data.timeSlot} (${data.timezone || 'Asia/Kolkata'})`
    : `${data.preferredDate || 'To be confirmed'} (preferred date; timing pending confirmation)`

  let subject
  let eyebrow
  let headline
  let intro
  let nextSteps = ''
  let detailRows = []

  switch (eventType) {
    case 'appointment_request_received':
      subject = `Viewing request received — ${data.bookingReference || ''}`.trim()
      eyebrow = 'Request Acknowledgement'
      headline = 'Your viewing request has been received.'
      intro = `Thank you, ${data.customerName || 'Guest'}. Your request has been saved with status Pending. This message acknowledges receipt only — your appointment is not confirmed until the studio reviews and confirms your time.`
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Status', value: 'Pending confirmation' },
        { label: 'Requested Date', value: dateLine },
        { label: 'Occasion', value: data.occasion },
        { label: 'Collection', value: data.collectionTitle },
      ]
      nextSteps = 'Keep your booking reference safe. You may check status, reschedule, or cancel anytime through the Request Lookup section on our Contact page.'
      break

    case 'appointment_confirmed':
      subject = `Appointment confirmed — ${data.bookingReference || ''}`.trim()
      eyebrow = 'Private Viewing Confirmed'
      headline = 'Your private viewing is confirmed.'
      intro = `Dear ${data.customerName || 'Guest'}, Prem Lehanga Studio has confirmed your viewing appointment.`
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Status', value: 'Confirmed' },
        { label: 'Date & Time', value: dateLine },
        { label: 'Occasion', value: data.occasion },
        { label: 'Collection', value: data.collectionTitle },
      ]
      nextSteps = 'If your plans change, please reschedule or cancel using your booking reference so the slot can be updated promptly.'
      break

    case 'appointment_rescheduled':
      subject = `Appointment rescheduled — ${data.bookingReference || ''}`.trim()
      eyebrow = 'Schedule Updated'
      headline = 'Your viewing schedule has been updated.'
      intro = `Your appointment request ${data.bookingReference || ''} has been rescheduled. Any earlier reminders for the previous time have been cancelled.`
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Status', value: 'Rescheduled' },
        { label: 'Updated Schedule', value: dateLine },
        { label: 'Occasion', value: data.occasion },
      ]
      nextSteps = data.reason ? `Note: ${data.reason}` : 'Please contact the studio directly if you need any further timing adjustment.'
      break

    case 'appointment_cancelled':
      subject = `Appointment cancelled — ${data.bookingReference || ''}`.trim()
      eyebrow = 'Cancellation Notice'
      headline = 'Your appointment has been cancelled.'
      intro = `Appointment ${data.bookingReference || ''} is now cancelled and all scheduled reminders have been stopped.`
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Status', value: 'Cancelled' },
        { label: 'Original Date', value: dateLine },
        { label: 'Reason', value: data.reason },
      ]
      nextSteps = 'Whenever you are ready, you are welcome to submit a new viewing request.'
      break

    case 'appointment_reminder':
      subject = `Reminder: upcoming viewing (${data.bookingReference || ''})`.trim()
      eyebrow = 'Appointment Reminder'
      headline = 'We look forward to welcoming you.'
      intro = `This is a reminder for your upcoming confirmed viewing at ${studioName}.`
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Status', value: data.status || 'Confirmed' },
        { label: 'Date & Time', value: dateLine },
        { label: 'Occasion', value: data.occasion },
      ]
      nextSteps = 'Please reach out promptly if you need to reschedule or cancel your visit.'
      break

    case 'studio_new_appointment':
      subject = `[Studio] New Pending viewing request ${data.bookingReference || ''}`.trim()
      eyebrow = 'Internal Studio Alert'
      headline = 'New viewing request received.'
      intro = 'A customer has submitted a private viewing request requiring studio review and confirmation.'
      detailRows = [
        { label: 'Booking Reference', value: data.bookingReference },
        { label: 'Customer', value: data.customerName },
        { label: 'Phone', value: data.phoneMasked || 'View in Admin' },
        { label: 'Requested Date', value: dateLine },
        { label: 'Occasion', value: data.occasion },
        { label: 'Collection', value: data.collectionTitle },
      ]
      nextSteps = 'Open /admin/appointments to review full contact details and confirm, reschedule, or decline.'
      break

    case 'studio_new_enquiry':
      subject = `[Studio] New enquiry logged — ${data.customerName || 'Customer'}`
      eyebrow = 'Internal Studio Alert'
      headline = 'New studio enquiry recorded.'
      intro = 'A new enquiry has been saved in the admin console.'
      detailRows = [
        { label: 'Customer', value: data.customerName },
        { label: 'Channel', value: data.enquiryType },
        { label: 'Status', value: data.status || 'New' },
      ]
      nextSteps = 'Open /admin/enquiries to view full contact information and assign a follow-up.'
      break

    case 'enquiry_acknowledgement':
    default:
      subject = `Enquiry received — ${studioName}`
      eyebrow = 'Enquiry Acknowledgement'
      headline = 'Thank you for reaching out.'
      intro = `Dear ${data.customerName || 'Guest'}, we have received your enquiry via ${data.enquiryType || 'Prem Lehanga Studio'} and logged it for studio follow-up.`
      detailRows = [
        { label: 'Status', value: 'Received' },
        { label: 'Reference', value: data.enquiryId },
      ]
      nextSteps = 'A studio representative will follow up directly with verified details.'
      break
  }

  return {
    subject,
    html: wrapEmailLayout({ studioName, eyebrow, headline, intro, detailRows, nextSteps, contactLine }),
    text: buildTextEmail({ studioName, eyebrow, headline, intro, detailRows, nextSteps, contactLine }),
  }
}

/**
 * Resolves the configured Meta-approved WhatsApp template name for an event.
 * Never invents template names — returns null if unset so the worker marks Skipped.
 */
export function resolveWhatsAppTemplateConfig(eventType, env = process.env) {
  const meta = getTemplateMeta(eventType)
  if (!meta) return null
  const templateName = String(env[meta.whatsappEnvVar] || '').trim()
  if (!templateName) return null
  return {
    templateName,
    languageCode: String(env.WHATSAPP_TEMPLATE_LANGUAGE || 'en').trim() || 'en',
  }
}

export function buildWhatsAppBodyParameters(eventType, data = {}) {
  const dateText = data.timeSlot
    ? `${data.preferredDate} ${data.timeSlot}`
    : String(data.preferredDate || 'TBD')
  switch (eventType) {
    case 'studio_new_enquiry':
      return [data.customerName || 'Guest', data.enquiryType || 'enquiry', data.status || 'New']
    case 'enquiry_acknowledgement':
      return [data.customerName || 'Guest', data.enquiryId || 'received']
    default:
      return [
        data.customerName || 'Guest',
        data.bookingReference || '-',
        dateText,
        data.status || 'Pending',
      ]
  }
}
