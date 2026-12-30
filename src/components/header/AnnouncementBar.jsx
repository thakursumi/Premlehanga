import { Fragment } from 'react'
import { useCatalog } from '../../context/CatalogContext'

export default function AnnouncementBar({ config }) {
  const { announcement } = useCatalog()
  const activeConfig = config ?? announcement
  if (!activeConfig?.enabled || !activeConfig.items?.length) return null

  return (
    <div className="concept-ribbon" role="region" aria-label="Site notice">
      {activeConfig.items.map((item, index) => (
        <Fragment key={`${index}-${item}`}>
          {index > 0 && <i aria-hidden="true" />}
          <span>{item}</span>
        </Fragment>
      ))}
    </div>
  )
}
