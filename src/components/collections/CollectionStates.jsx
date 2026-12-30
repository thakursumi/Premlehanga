import { Component } from 'react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageMeta from '../PageMeta'

export function CollectionNotFoundState() {
  return (
    <section className="not-found">
      <PageMeta title="Collection Not Found" description="This collection is not part of the Prem Lehanga Studio preview." />
      <div className="not-found__number">04</div>
      <p className="eyebrow">Collection not found</p>
      <h1>This edit is <em>not here.</em></h1>
      <p>The collection you asked for is not part of this preview. Explore the active edits or reach out to the studio.</p>
      <div className="not-found__actions">
        <Link className="button button--burgundy" to="/collections">
          Explore all collections <ArrowUpRight size={15} />
        </Link>
        <Link className="button button--outline-dark" to="/contact">
          Contact the studio <ArrowUpRight size={15} />
        </Link>
      </div>
    </section>
  )
}

export function CollectionEmptyState({ onReset, query }) {
  return (
    <div className="collection-empty" role="status" aria-live="polite">
      <div className="collection-empty__ornament" aria-hidden="true">✳</div>
      <p className="eyebrow">No matching edit</p>
      <h3>Nothing in this preview<br />matches just yet.</h3>
      <p>
        {query
          ? `We found no illustrative designs matching “${query}”. Try another term or clear your filters.`
          : 'This edit currently has no illustrative designs matching the active filter.'}
      </p>
      <div className="collection-empty__actions">
        <button className="button button--burgundy" type="button" onClick={onReset}>
          Reset the edit <RotateCcw size={15} />
        </button>
        <Link className="button button--outline-dark" to="/contact">
          Contact the studio <ArrowUpRight size={15} />
        </Link>
      </div>
    </div>
  )
}

export function CollectionLoadingState({ count = 3 }) {
  return (
    <div className="catalogue-grid catalogue-grid--trio" aria-busy="true" aria-label="Loading collection designs">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="catalogue-skeleton">
          <div className="catalogue-skeleton__media" />
          <div className="catalogue-skeleton__line catalogue-skeleton__line--short" />
          <div className="catalogue-skeleton__line" />
        </div>
      ))}
    </div>
  )
}

export class CollectionErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="not-found" role="alert">
          <p className="eyebrow">Display error</p>
          <h1>Something paused<br /><em>this view.</em></h1>
          <p>We could not finish rendering this collection preview. Reload the view or return to the homepage.</p>
          <div className="not-found__actions">
            <button type="button" className="button button--burgundy" onClick={() => this.setState({ hasError: false })}>
              Try again <RotateCcw size={15} />
            </button>
            <Link className="button button--outline-dark" to="/">
              Return home <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>
      )
    }
    return this.props.children
  }
}
