import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  WISHLIST_META_KEY,
  WISHLIST_STORAGE_KEY,
  parseWishlistItems,
  parseWishlistMeta,
} from '../utils/wishlistStorage'

const WishlistContext = createContext(null)

function safeReadItems() {
  if (typeof window === 'undefined') return []
  try {
    return parseWishlistItems(window.localStorage.getItem(WISHLIST_STORAGE_KEY))
  } catch {
    return []
  }
}

function safeReadMeta() {
  if (typeof window === 'undefined') return { version: 1, savedAt: {} }
  try {
    return parseWishlistMeta(window.localStorage.getItem(WISHLIST_META_KEY))
  } catch {
    return { version: 1, savedAt: {} }
  }
}

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(safeReadItems)
  const [meta, setMeta] = useState(safeReadMeta)
  const [hydrated, setHydrated] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const itemsRef = useRef(items)
  const undoTimerRef = useRef(null)
  itemsRef.current = items

  useEffect(() => {
    setHydrated(true)
  }, [])

  // Persist primary string[] key strictly for backward compatibility with older versions/tests
  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items))
      window.localStorage.setItem(WISHLIST_META_KEY, JSON.stringify(meta))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [items, meta, hydrated])

  // Cross-tab localStorage synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onStorage = (event) => {
      if (event.key === WISHLIST_STORAGE_KEY) {
        setItems(parseWishlistItems(event.newValue))
      } else if (event.key === WISHLIST_META_KEY) {
        setMeta(parseWishlistMeta(event.newValue))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const showFeedback = useCallback((nextFeedback) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    setFeedback(nextFeedback)
    undoTimerRef.current = window.setTimeout(() => {
      setFeedback(null)
    }, 4500)
  }, [])

  const dismissFeedback = useCallback(() => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    setFeedback(null)
  }, [])

  const toggle = useCallback((slug, label = 'Design') => {
    const current = itemsRef.current
    const exists = current.includes(slug)
    if (exists) {
      const previousIndex = current.indexOf(slug)
      setItems((prev) => prev.filter((item) => item !== slug))
      showFeedback({ type: 'removed', slug, label, previousIndex, canUndo: true })
      return
    }
    setItems((prev) => (prev.includes(slug) ? prev : [...prev, slug]))
    setMeta((prevMeta) => ({
      version: 1,
      savedAt: { ...prevMeta.savedAt, [slug]: new Date().toISOString() },
    }))
    showFeedback({ type: 'saved', slug, label, canUndo: false })
  }, [showFeedback])

  const remove = useCallback((slug, label = 'Design') => {
    const current = itemsRef.current
    if (!current.includes(slug)) return
    const previousIndex = current.indexOf(slug)
    setItems((prev) => prev.filter((item) => item !== slug))
    showFeedback({ type: 'removed', slug, label, previousIndex, canUndo: true })
  }, [showFeedback])

  const undoLastRemoval = useCallback(() => {
    if (!feedback || feedback.type !== 'removed' || !feedback.slug) return
    const { slug, previousIndex, label } = feedback
    setItems((current) => {
      if (current.includes(slug)) return current
      const next = [...current]
      const insertAt = Number.isInteger(previousIndex) && previousIndex >= 0 && previousIndex <= next.length
        ? previousIndex
        : next.length
      next.splice(insertAt, 0, slug)
      return next
    })
    showFeedback({ type: 'restored', slug, label, canUndo: false })
  }, [feedback, showFeedback])

  const removeSlugs = useCallback((slugsToRemove) => {
    const removeSet = new Set(slugsToRemove)
    if (!removeSet.size) return
    setItems((current) => current.filter((item) => !removeSet.has(item)))
    setMeta((prevMeta) => {
      const nextSavedAt = { ...prevMeta.savedAt }
      for (const s of removeSet) delete nextSavedAt[s]
      return { version: 1, savedAt: nextSavedAt }
    })
  }, [])

  useEffect(() => () => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
  }, [])

  const value = useMemo(() => ({
    items,
    savedAt: meta.savedAt,
    count: items.length,
    hydrated,
    storageError,
    feedback,
    isSaved: (slug) => items.includes(slug),
    toggle,
    remove,
    removeSlugs,
    undoLastRemoval,
    dismissFeedback,
  }), [items, meta.savedAt, hydrated, storageError, feedback, toggle, remove, removeSlugs, undoLastRemoval, dismissFeedback])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used inside WishlistProvider')
  return context
}
