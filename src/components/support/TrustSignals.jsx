import { CalendarCheck, Lock, ShieldCheck } from 'lucide-react'
import { useCatalog } from '../../context/CatalogContext'
import InstagramMark from '../InstagramMark'

/**
 * Honest customer trust strip.
 * Zero fake reviews, fabricated ratings, imaginary endorsements, or unverified guarantees.
 */
export default function TrustSignals() {
  const { brand } = useCatalog()

  const items = [
    {
      icon: CalendarCheck,
      title: 'Transparent requests',
      copy: 'Every viewing request receives a unique reference and stays Pending until confirmed directly by the studio.',
    },
    {
      icon: InstagramMark,
      title: 'Verified social presence',
      copy: `Connect directly via ${brand.instagramHandle} — unverified numbers and guessed locations are never published.`,
    },
    {
      icon: Lock,
      title: 'No tracking cookies',
      copy: 'Your saved wishlist stays privately in your own browser storage with zero advertising or analytics trackers.',
    },
    {
      icon: ShieldCheck,
      title: 'Honest preview labeling',
      copy: 'Editorial concepts and illustrative titles are clearly labeled until confirmed by Prem Lehanga Studio.',
    },
  ]

  return (
    <section className="trust-strip" aria-label="Studio transparency and customer trust">
      <div className="trust-strip__inner">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="trust-item">
              <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
