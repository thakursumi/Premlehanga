import { useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import PageMeta from '../components/PageMeta'
import TrustSignals from '../components/support/TrustSignals'

export default function FaqPage() {
  const { brand, faqItems } = useCatalog()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [openId, setOpenId] = useState(faqItems[0]?.id || null)

  const categories = useMemo(() => {
    const present = [...new Set(faqItems.map((it) => it.category))]
    return ['All', ...present]
  }, [faqItems])

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'All') return faqItems
    return faqItems.filter((it) => it.category === selectedCategory)
  }, [faqItems, selectedCategory])

  return (
    <div className="faq-page">
      <PageMeta
        title="Frequently Asked Questions"
        description="Honest answers about visiting Prem Lehanga Studio, appointment requests, privacy, and illustrative preview content."
      />

      <section className="info-hero">
        <div className="info-hero__inner">
          <p className="eyebrow"><span className="gold-dot" /> Customer support</p>
          <h1>Frequently asked<br /><em>questions.</em></h1>
          <p className="info-hero__lead">
            Clear answers grounded in how Prem Lehanga Studio operates today. Where business details await owner confirmation, we say so plainly rather than guessing.
          </p>
        </div>
      </section>

      <section className="faq-section" aria-label="FAQ list">
        <div className="faq-section__inner">
          <div className="faq-chips" role="group" aria-label="Filter questions by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-chip${selectedCategory === cat ? ' is-active' : ''}`}
                aria-pressed={selectedCategory === cat}
                onClick={() => {
                  setSelectedCategory(cat)
                  const first = cat === 'All' ? faqItems[0] : faqItems.find((i) => i.category === cat)
                  setOpenId(first?.id || null)
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="faq-list">
            {visibleItems.map((item) => {
              const expanded = openId === item.id
              const panelId = `faq-panel-${item.id}`
              return (
                <div key={item.id} className="faq-item">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenId(expanded ? null : item.id)}
                  >
                    <span className="faq-trigger__meta">
                      <span className="faq-trigger__cat">{item.category}</span>
                      <span className="faq-trigger__q">{item.question}</span>
                    </span>
                    <ChevronDown size={20} aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={panelId} role="region" aria-label={item.question} className="faq-panel">
                      <p>{item.answer}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="contact-faq-preview__head" style={{ paddingTop: 12 }}>
            <div>
              <p className="eyebrow">Still have a question?</p>
              <h2 style={{ fontSize: 28 }}>Speak with <em>the studio.</em></h2>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link className="button button--burgundy" to="/contact">
                Request private viewing <ArrowUpRight size={15} />
              </Link>
              <a className="button button--outline-dark" href={brand.instagramUrl} target="_blank" rel="noreferrer">
                Message on Instagram <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <TrustSignals />
    </div>
  )
}
