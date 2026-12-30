import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const QuickViewContext = createContext(null)

export function QuickViewProvider({ children }) {
  const [product, setProduct] = useState(null)
  const triggerRef = useRef(null)

  const openQuickView = useCallback((nextProduct, triggerEl = null) => {
    triggerRef.current = triggerEl || document.activeElement
    setProduct(nextProduct)
  }, [])

  const closeQuickView = useCallback((restoreFocus = true) => {
    const el = triggerRef.current
    triggerRef.current = null
    setProduct(null)
    if (restoreFocus && el && typeof el.focus === 'function') {
      window.requestAnimationFrame(() => el.focus())
    }
  }, [])

  const value = useMemo(() => ({
    product,
    isOpen: Boolean(product),
    openQuickView,
    closeQuickView,
  }), [product, openQuickView, closeQuickView])

  return (
    <QuickViewContext.Provider value={value}>
      {children}
    </QuickViewContext.Provider>
  )
}

export function useQuickView() {
  const context = useContext(QuickViewContext)
  if (!context) throw new Error('useQuickView must be used inside QuickViewProvider')
  return context
}
