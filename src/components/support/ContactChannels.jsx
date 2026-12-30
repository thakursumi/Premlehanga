import { ArrowUpRight, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useCatalog } from '../../context/CatalogContext'
import InstagramMark from '../InstagramMark'
import WhatsAppEnquiryButton from '../WhatsAppEnquiryButton'

/**
 * Renders only verified, configured communication and studio details.
 * Empty/unverified channels are hidden cleanly (no fake numbers or guessed pins).
 */
export default function ContactChannels({ variant = 'dark', whatsappMessage = '' }) {
  const { brand } = useCatalog()
  const isLight = variant === 'light'
  const rowClass = `channel-row${isLight ? ' channel-row--light' : ''}`
  const telHref = brand.verifiedPhone ? `tel:${brand.verifiedPhone.replace(/[^\d+]/g, '')}` : ''

  return (
    <div className="contact-channels">
      <div className={rowClass}>
        <span className="channel-row__icon" aria-hidden="true"><InstagramMark size={16} /></span>
        <div className="channel-row__body">
          <span>Verified Social</span>
          <a href={brand.instagramUrl} target="_blank" rel="noreferrer">
            {brand.instagramHandle} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <small>Official Prem Lehanga Studio profile for direct updates.</small>
        </div>
      </div>

      {brand.verifiedPhone && (
        <div className={rowClass}>
          <span className="channel-row__icon" aria-hidden="true"><Phone size={16} /></span>
          <div className="channel-row__body">
            <span>Telephone</span>
            <a href={telHref}>{brand.verifiedPhone}</a>
          </div>
        </div>
      )}

      {brand.verifiedEmail && (
        <div className={rowClass}>
          <span className="channel-row__icon" aria-hidden="true"><Mail size={16} /></span>
          <div className="channel-row__body">
            <span>Email</span>
            <a href={`mailto:${brand.verifiedEmail}`}>{brand.verifiedEmail}</a>
          </div>
        </div>
      )}

      {brand.verifiedAddress ? (
        <div className={rowClass}>
          <span className="channel-row__icon" aria-hidden="true"><MapPin size={16} /></span>
          <div className="channel-row__body">
            <span>Studio Location</span>
            <strong>{brand.verifiedAddress}</strong>
            {brand.mapsUrl && /^https:\/\//.test(brand.mapsUrl) && (
              <a href={brand.mapsUrl} target="_blank" rel="noreferrer">
                Open in Maps / Get Directions <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className={rowClass}>
          <span className="channel-row__icon" aria-hidden="true"><MapPin size={16} /></span>
          <div className="channel-row__body">
            <span>Studio Location</span>
            <strong>Awaiting studio address verification</strong>
            <small>{brand.studioVisitCopy}</small>
          </div>
        </div>
      )}

      {brand.businessHours && (
        <div className={rowClass}>
          <span className="channel-row__icon" aria-hidden="true"><Clock size={16} /></span>
          <div className="channel-row__body">
            <span>Studio Hours</span>
            <strong>{brand.businessHours}</strong>
          </div>
        </div>
      )}

      <WhatsAppEnquiryButton
        message={whatsappMessage || 'Hello Prem Lehanga Studio, I would like to enquire about a private viewing.'}
        className={`button ${isLight ? 'button--outline-dark' : 'button--outline-light'}`}
      />
    </div>
  )
}
