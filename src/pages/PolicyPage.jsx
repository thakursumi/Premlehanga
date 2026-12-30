import { ArrowUpRight, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import PageMeta from '../components/PageMeta'

const POLICY_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/appointment-policy', label: 'Appointment Policy' },
  { to: '/faq', label: 'FAQs' },
]

export default function PolicyPage({ slug }) {
  const { brand, policyDocs, policiesMeta } = useCatalog()
  const doc = policyDocs[slug]
  const override = policiesMeta?.[slug]
  const isPublished = override?.status === 'published'

  if (!doc) return null

  return (
    <div className="policy-page">
      <PageMeta
        title={doc.title}
        description={`${doc.title} for Prem Lehanga Studio — accurate to the current website implementation.`}
      />

      <section className="info-hero">
        <div className="info-hero__inner">
          <p className="eyebrow"><span className="gold-dot" /> {isPublished ? 'Published Studio Policy' : doc.eyebrow}</p>
          <h1>{doc.title}</h1>
          <p className="info-hero__lead">{override?.intro || doc.summary}</p>
        </div>
      </section>

      <section className="policy-body">
        <div className="policy-body__inner">
          <div className={`policy-draft-banner${isPublished ? ' policy-draft-banner--published' : ''}`} role="note">
            <Info size={18} style={{ flex: 'none', marginTop: 2 }} aria-hidden="true" />
            <span>
              {isPublished
                ? `Published by Prem Lehanga Studio${override.lastUpdated ? ` · Last updated ${override.lastUpdated}` : ''}.`
                : doc.disclaimer}
            </span>
          </div>

          {doc.sections.map((sec) => (
            <article key={sec.heading} className="policy-section">
              <h2>{sec.heading}</h2>
              {sec.body.map((para, idx) => (
                <p key={idx}>{para.replaceAll('`', '')}</p>
              ))}
            </article>
          ))}

          <nav className="policy-nav-row" aria-label="Related policy pages">
            {POLICY_LINKS.filter((l) => l.to !== `/${slug}`).map((l) => (
              <Link key={l.to} className="button button--outline-dark" to={l.to}>
                {l.label} <ArrowUpRight size={14} />
              </Link>
            ))}
            <a className="button button--burgundy" href={brand.instagramUrl} target="_blank" rel="noreferrer">
              Contact on Instagram <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
      </section>
    </div>
  )
}
