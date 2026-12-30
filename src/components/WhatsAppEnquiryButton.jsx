import { ArrowUpRight, MessageCircle } from 'lucide-react'
import { useCatalog } from '../context/CatalogContext'

/**
 * Click-to-chat WhatsApp enquiry link.
 * Strictly hidden unless the studio configures AND enables a verified business number.
 * Never fabricates placeholder numbers or auto-sends messages.
 */
export default function WhatsAppEnquiryButton({
  message = '',
  label = 'Enquire on WhatsApp',
  className = 'button button--outline-dark',
}) {
  const { brand } = useCatalog()
  const wa = brand?.whatsappEnquiry
  if (!wa?.enabled || !wa?.url) return null

  const href = message
    ? `${wa.url}?text=${encodeURIComponent(message)}`
    : wa.url

  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      <MessageCircle size={15} aria-hidden="true" />
      {label}
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  )
}
