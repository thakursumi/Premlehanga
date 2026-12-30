import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import {
  createIdempotencyKey,
  fetchAvailability,
  submitAppointmentRequest,
} from '../utils/appointmentApi'
import { localDateInputValue } from '../utils/dates'
import { normalizeEnquiryForm, PHONE_PATTERN, validateEnquiryForm } from '../utils/validation'
import InstagramMark from './InstagramMark'

const FIELD_ORDER = ['name', 'phone', 'email', 'date', 'timeSlot', 'occasion']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function EnquiryForm({
  compact = false,
  initialCollection = '',
  initialNote = '',
  selectedProductSlugs = [],
}) {
  const { brand, collections } = useCatalog()
  const idPrefix = useId().replace(/:/g, '')
  const formRef = useRef(null)
  const idempotencyKeyRef = useRef(createIdempotencyKey())
  const submittingRef = useRef(false)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    date: '',
    timeSlot: '',
    occasion: '',
    collection: initialCollection,
    note: initialNote,
    marketingConsent: false,
  })
  const prevPrefillRef = useRef({ initialCollection, initialNote })

  const [availability, setAvailability] = useState(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [copiedRef, setCopiedRef] = useState(false)
  const [copiedToken, setCopiedToken] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  useEffect(() => {
    if (
      prevPrefillRef.current.initialCollection !== initialCollection
      || prevPrefillRef.current.initialNote !== initialNote
    ) {
      prevPrefillRef.current = { initialCollection, initialNote }
      setForm((current) => ({
        ...current,
        collection: initialCollection,
        note: initialNote,
      }))
      idempotencyKeyRef.current = createIdempotencyKey()
    }
  }, [initialCollection, initialNote])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoadingSlots(Boolean(form.date))
    setAvailabilityError('')
    fetchAvailability(form.date, controller.signal)
      .then((data) => {
        if (!active) return
        setAvailability(data)
        if (!data.isLiveSlotsConfigured) {
          setForm((prev) => (prev.timeSlot ? { ...prev, timeSlot: '' } : prev))
        }
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        setAvailability(null)
        setAvailabilityError('Availability could not be loaded. Please try again shortly.')
      })
      .finally(() => {
        if (active) setLoadingSlots(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [form.date])

  const errorCount = Object.keys(errors).length
  const liveSlots = Boolean(availability?.isLiveSlotsConfigured)

  function update(event) {
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? checked : value
    setForm((current) => ({
      ...current,
      [name]: nextValue,
      ...(name === 'date' ? { timeSlot: '' } : {}),
    }))
    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
    setServerError('')
    idempotencyKeyRef.current = createIdempotencyKey()
  }

  function selectSlot(time) {
    setForm((current) => ({ ...current, timeSlot: time }))
    setErrors((current) => {
      if (!current.timeSlot) return current
      const next = { ...current }
      delete next.timeSlot
      return next
    })
    setServerError('')
    idempotencyKeyRef.current = createIdempotencyKey()
  }

  async function copyText(text, kind) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFailed(false)
      if (kind === 'ref') setCopiedRef(true)
      else setCopiedToken(true)
    } catch {
      setCopyFailed(true)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (submittingRef.current) return

    const clientCheck = validateEnquiryForm(form, localDateInputValue())
    const nextErrors = { ...clientCheck.errors }
    const emailTrimmed = String(form.email || '').trim().toLowerCase()
    if (emailTrimmed && !EMAIL_RE.test(emailTrimmed)) {
      nextErrors.email = 'Enter a valid email address or leave this field blank.'
    }
    if (liveSlots && !form.timeSlot) {
      nextErrors.timeSlot = 'Please choose an available time slot.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setServerError('')
      const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field])
      if (firstInvalid) formRef.current?.querySelector(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setErrors({})
    setServerError('')
    setSubmitting(true)
    submittingRef.current = true

    const normalized = clientCheck.normalized
    const selectedCollection = collections.find((c) => c.title === normalized.collection)

    try {
      const result = await submitAppointmentRequest(
        {
          name: normalized.name,
          phone: normalized.phone,
          email: emailTrimmed || undefined,
          preferredDate: normalized.date,
          timeSlot: liveSlots ? form.timeSlot : undefined,
          occasion: normalized.occasion,
          collectionSlug: selectedCollection?.slug || undefined,
          productSlugs: selectedProductSlugs,
          note: normalized.note || undefined,
          marketingConsent: Boolean(form.marketingConsent),
        },
        idempotencyKeyRef.current,
      )
      setReceipt(result)
      setCopiedRef(false)
      setCopiedToken(false)
      setCopyFailed(false)
    } catch (err) {
      if (err?.fields) {
        setErrors(err.fields)
        const firstInvalid = FIELD_ORDER.find((field) => err.fields[field])
        if (firstInvalid) formRef.current?.querySelector(`[name="${firstInvalid}"]`)?.focus()
      }
      if (err?.updatedAvailability) {
        setAvailability(err.updatedAvailability)
        setForm((prev) => ({ ...prev, timeSlot: '' }))
      }
      setServerError(err?.message || 'Unable to submit your appointment request. Your entries have been preserved — please try again.')
    } finally {
      setSubmitting(false)
      submittingRef.current = false
    }
  }

  function startNewRequest() {
    setReceipt(null)
    setForm({
      name: '',
      phone: '',
      email: '',
      date: '',
      timeSlot: '',
      occasion: '',
      collection: '',
      note: '',
      marketingConsent: false,
    })
    setErrors({})
    setServerError('')
    idempotencyKeyRef.current = createIdempotencyKey()
  }

  if (receipt?.appointment) {
    const appt = receipt.appointment
    return (
      <div className={`enquiry-form-wrap ${compact ? 'enquiry-form-wrap--compact' : ''}`}>
        <div className="booking-ack" role="status" aria-live="polite">
          <div className="booking-ack__head">
            <span className="booking-ack__icon" aria-hidden="true"><Check size={18} /></span>
            <div>
              <h3>Your appointment request has been received.</h3>
              <p>
                {appt.status === 'Confirmed'
                  ? 'Your appointment is confirmed.'
                  : 'Your request is saved with status Pending. It is not confirmed until the studio reviews and confirms your time.'}
              </p>
            </div>
          </div>

          <div className="booking-ref-card">
            <div className="booking-ref-row">
              <span>Booking reference</span>
              <strong>{appt.bookingReference}</strong>
            </div>
            <div className="booking-ref-row">
              <span>Status</span>
              <span className="booking-status-pill">{appt.status}</span>
            </div>
            {receipt.lookupToken && (
              <div className="booking-ref-row">
                <span>Private lookup token</span>
                <strong>{receipt.lookupToken}</strong>
              </div>
            )}
          </div>

          <dl className="booking-ack__meta">
            <div><dt>Requested date</dt><dd>{appt.preferredDate}</dd></div>
            {appt.timeSlot && <div><dt>Time slot ({appt.timezone})</dt><dd>{appt.timeSlot}</dd></div>}
            <div><dt>Occasion</dt><dd>{appt.occasion}</dd></div>
            {appt.collectionTitle && <div><dt>Collection</dt><dd>{appt.collectionTitle}</dd></div>}
            {appt.products?.length > 0 && (
              <div>
                <dt>Selected designs</dt>
                <dd>{appt.products.map((p) => p.title).join(', ')}</dd>
              </div>
            )}
            <div><dt>Contact phone</dt><dd>{appt.phoneMasked}</dd></div>
            <div><dt>Notification delivery</dt><dd>Pending provider setup</dd></div>
          </dl>

          {receipt.lookupToken && (
            <p className="booking-ack__token-note">
              Save your booking reference and lookup token (or use your phone number) in the Request Lookup section below to check status, reschedule, or cancel.
            </p>
          )}

          {copyFailed && (
            <p className="field-error" role="alert">
              Unable to copy automatically. Select and copy the reference above manually.
            </p>
          )}

          <div className="booking-ack__actions">
            <button type="button" className="button button--outline-light" onClick={() => copyText(appt.bookingReference, 'ref')}>
              <Copy size={14} /> {copiedRef ? 'Reference copied' : 'Copy reference'}
            </button>
            {receipt.lookupToken && (
              <button type="button" className="button button--outline-light" onClick={() => copyText(receipt.lookupToken, 'token')}>
                <Copy size={14} /> {copiedToken ? 'Token copied' : 'Copy token'}
              </button>
            )}
            <a className="button button--gold" href={brand.instagramUrl} target="_blank" rel="noreferrer">
              <InstagramMark size={15} /> Open Instagram <ArrowUpRight size={14} />
            </a>
            <Link className="button button--outline-light" to="/collections">
              Return to collections
            </Link>
            <button type="button" className="button button--outline-light" onClick={startNewRequest}>
              <RefreshCw size={14} /> Submit another request
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`enquiry-form-wrap ${compact ? 'enquiry-form-wrap--compact' : ''}`}>
      <form ref={formRef} className="enquiry-form" onSubmit={submit} noValidate>
        {errorCount > 0 && (
          <div className="form-error-summary" role="alert">
            Please review {errorCount === 1 ? 'the highlighted field' : `the ${errorCount} highlighted fields`} before submitting your appointment request.
          </div>
        )}
        {serverError && (
          <div className="booking-server-error" role="alert">
            {serverError}
          </div>
        )}
        <div className="form-grid">
          <label>
            <span>Full name</span>
            <input
              name="name"
              value={form.name}
              onChange={update}
              autoComplete="name"
              placeholder="Your name"
              minLength="2"
              maxLength="100"
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
            />
            {errors.name && <span id={`${idPrefix}-name-error`} className="field-error" role="alert">{errors.name}</span>}
          </label>
          <label>
            <span>Phone number</span>
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={update}
              autoComplete="tel"
              inputMode="tel"
              pattern={PHONE_PATTERN}
              title="Enter a valid phone number (7–15 digits)"
              placeholder="Include country code"
              required
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? `${idPrefix}-phone-error` : undefined}
            />
            {errors.phone && <span id={`${idPrefix}-phone-error`} className="field-error" role="alert">{errors.phone}</span>}
          </label>
          <label>
            <span>Email <small>Optional</small></span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              autoComplete="email"
              inputMode="email"
              placeholder="name@example.com"
              maxLength="160"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
            />
            {errors.email && <span id={`${idPrefix}-email-error`} className="field-error" role="alert">{errors.email}</span>}
          </label>
          <label>
            <span>Occasion</span>
            <input
              name="occasion"
              value={form.occasion}
              onChange={update}
              placeholder="Wedding, reception…"
              minLength="2"
              maxLength="100"
              required
              aria-invalid={Boolean(errors.occasion)}
              aria-describedby={errors.occasion ? `${idPrefix}-occasion-error` : undefined}
            />
            {errors.occasion && <span id={`${idPrefix}-occasion-error`} className="field-error" role="alert">{errors.occasion}</span>}
          </label>
          <label>
            <span>Preferred date</span>
            <input
              name="date"
              type="date"
              min={localDateInputValue()}
              value={form.date}
              onChange={update}
              required
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? `${idPrefix}-date-error` : undefined}
            />
            {errors.date && <span id={`${idPrefix}-date-error`} className="field-error" role="alert">{errors.date}</span>}
          </label>
          <label>
            <span>Collection of interest <small>Optional</small></span>
            <select name="collection" value={form.collection} onChange={update}>
              <option value="">Choose an illustrative grouping</option>
              {collections.map((collection) => <option key={collection.slug} value={collection.title}>{collection.title}</option>)}
            </select>
          </label>

          {form.date && (
            <div className="form-grid__wide slot-picker">
              {loadingSlots && <p className="slot-picker__note">Checking studio availability…</p>}
              {!loadingSlots && availabilityError && <p className="field-error" role="alert">{availabilityError}</p>}
              {!loadingSlots && availability && !availability.isLiveSlotsConfigured && (
                <p className="slot-picker__note">
                  {availability.message} (Timezone: {availability.timezone})
                </p>
              )}
              {!loadingSlots && availability?.isLiveSlotsConfigured && (
                <>
                  <span className="slot-picker__note">
                    Available time slots for {form.date} ({availability.timezone})
                  </span>
                  {availability.slots?.length ? (
                    <div className="slot-picker__grid" role="group" aria-label="Available time slots">
                      {availability.slots.map((slot) => {
                        const selected = form.timeSlot === slot.time
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            name="timeSlot"
                            className={`slot-btn${selected ? ' is-selected' : ''}`}
                            disabled={!slot.available}
                            aria-pressed={selected}
                            onClick={() => selectSlot(slot.time)}
                          >
                            <span>{slot.time}</span>
                            <small>{slot.available ? `${slot.remaining} left` : 'Full'}</small>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="slot-picker__note">No appointment slots are available on this date. Please pick another day.</p>
                  )}
                  {errors.timeSlot && <span className="field-error" role="alert">{errors.timeSlot}</span>}
                </>
              )}
            </div>
          )}

          <label className="form-grid__wide">
            <span>A note for the studio <small>Optional</small></span>
            <textarea name="note" value={form.note} onChange={update} rows="3" maxLength="1000" placeholder="Share anything you would like the team to know." />
            {errors.note && <span className="field-error" role="alert">{errors.note}</span>}
          </label>

          <label className="form-grid__wide consent-check">
            <input
              type="checkbox"
              name="marketingConsent"
              checked={form.marketingConsent}
              onChange={update}
            />
            <span>Optional: keep me informed about future studio collections and private previews.</span>
          </label>
        </div>

        <button className="button button--gold form-submit" type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Submitting request…' : 'Submit viewing request'} <ArrowUpRight size={16} />
        </button>
        <p className="form-privacy">
          Requests are saved securely as <strong>Pending</strong> until confirmed directly by the studio. No booking is auto-confirmed.
        </p>
        <p className="form-policy-note">
          Review our <Link to="/appointment-policy">Appointment Policy</Link> and <Link to="/privacy-policy">Privacy Policy</Link> draft for how requests and browser data are handled.
        </p>
      </form>
    </div>
  )
}
