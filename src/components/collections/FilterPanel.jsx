import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, ChevronDown, RotateCcw, X } from 'lucide-react'
import { COUTURE_TRANSITION } from '../../lib/motion'

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

function FacetAccordion({ title, defaultOpen = true, activeCount = 0, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="facet-group">
      <button
        type="button"
        className="facet-group__toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>
          {title}
          {activeCount > 0 && <>{' '}<span className="facet-group__badge" aria-label={`${activeCount} selected`}>{activeCount}</span></>}
        </span>
        <ChevronDown size={15} className={open ? 'is-open' : ''} aria-hidden="true" />
      </button>
      {open && <div className="facet-group__body">{children}</div>}
    </div>
  )
}

export function ColorSwatchFilter({ options, selected, onToggle }) {
  if (!options?.length) return null
  return (
    <FacetAccordion title="Colour" activeCount={selected.length}>
      <div className="swatch-grid" role="group" aria-label="Filter by colour">
        {options.map((opt) => {
          const isActive = selected.includes(opt.value)
          return (
            <button
              key={opt.value}
              type="button"
              className={`swatch-option${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onToggle(opt.value)}
            >
              <span className="swatch-dot" style={{ backgroundColor: opt.hex }} aria-hidden="true">
                {isActive && <Check size={12} />}
              </span>
              <span className="swatch-label">{opt.label}</span>
              <span className="swatch-count" aria-hidden="true">{opt.count}</span>
            </button>
          )
        })}
      </div>
    </FacetAccordion>
  )
}

function FilterGroups({ facets, selection, onToggle }) {
  const renderCheckboxGroup = (key, title, options) => {
    if (!options?.length) return null
    const selected = selection[key] || []
    return (
      <FacetAccordion key={key} title={title} activeCount={selected.length}>
        <div className="facet-list">
          {options.map((opt) => {
            const checked = selected.includes(opt.value)
            return (
              <label key={opt.value} className="facet-check">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(key, opt.value)}
                />
                <span className="facet-check__box" aria-hidden="true">
                  {checked && <Check size={12} />}
                </span>
                <span className="facet-check__label">{opt.label}</span>
                <span className="facet-check__count">{opt.count}</span>
              </label>
            )
          })}
        </div>
      </FacetAccordion>
    )
  }

  return (
    <div className="facet-groups">
      {renderCheckboxGroup('collections', 'Collection', facets.collection)}
      {renderCheckboxGroup('occasions', 'Occasion', facets.occasion)}
      <ColorSwatchFilter
        options={facets.color}
        selected={selection.colors || []}
        onToggle={(val) => onToggle('colors', val)}
      />
      {renderCheckboxGroup('fabrics', 'Fabric', facets.fabric)}
      {renderCheckboxGroup('embroidery', 'Embroidery', facets.embroidery)}
      {renderCheckboxGroup('sizes', 'Size', facets.size)}
    </div>
  )
}

/**
 * Expandable Desktop Filter Panel (instant updates).
 */
export function DesktopFilterPanel({ isOpen, facets, selection, onToggle, onClearAll, activeCount }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="filter-panel-desktop"
          aria-label="Filter options"
          initial={reduce ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modalPanel}
        >
          <FilterGroups facets={facets} selection={selection} onToggle={onToggle} />
          <div className="filter-panel-desktop__footer">
            <span className="filter-panel-desktop__meta">
              Only dimensions backed by verified product data are shown.
            </span>
            {activeCount > 0 && (
              <button type="button" className="reset-filters" onClick={onClearAll}>
                <RotateCcw size={13} aria-hidden="true" /> Clear all filters
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * Mobile Accessible Filter Drawer (staged selections + explicit Apply).
 */
export function MobileFilterDrawer({
  isOpen,
  onClose,
  triggerRef,
  facets,
  appliedSelection,
  onApply,
  computePreviewCount,
}) {
  const reduce = useReducedMotion()
  const panelRef = useRef(null)
  const closeBtnRef = useRef(null)
  const [pending, setPending] = useState(appliedSelection)

  useEffect(() => {
    if (!isOpen) return undefined
    setPending(appliedSelection)
    document.body.classList.add('has-modal')
    const timer = window.setTimeout(() => closeBtnRef.current?.focus(), 30)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)]
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('has-modal')
      triggerRef?.current?.focus?.()
    }
  }, [isOpen, appliedSelection, onClose, triggerRef])

  function togglePending(key, value) {
    setPending((current) => {
      const list = current[key] || []
      return {
        ...current,
        [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
      }
    })
  }

  function clearPending() {
    setPending({ collections: [], occasions: [], colors: [], fabrics: [], embroidery: [], sizes: [] })
  }

  const previewCount = computePreviewCount(pending)

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="filter-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Filter collection designs"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.modal}
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
          <motion.div
            ref={panelRef}
            className="filter-drawer-panel"
            initial={reduce ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: '100%' }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.drawer}
          >
            <div className="filter-drawer__head">
              <div>
                <p className="eyebrow">Refine edit</p>
                <h2>Filters</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="icon-button"
                onClick={onClose}
                aria-label="Close filters"
              >
                <X size={20} />
              </button>
            </div>

            <div className="filter-drawer__body">
              <FilterGroups facets={facets} selection={pending} onToggle={togglePending} />
              <p className="filter-drawer__note">
                Additional filters (colour, fabric, size, price) appear automatically once verified product data is added.
              </p>
            </div>

            <div className="filter-drawer__foot">
              <button type="button" className="button button--outline-dark" onClick={clearPending}>
                Clear all
              </button>
              <button
                type="button"
                className="button button--burgundy"
                onClick={() => {
                  onApply(pending)
                  onClose()
                }}
              >
                Show {previewCount} {previewCount === 1 ? 'design' : 'designs'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
