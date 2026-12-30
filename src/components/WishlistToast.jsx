import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { RotateCcw, X } from 'lucide-react'
import { useWishlist } from '../context/WishlistContext'
import { COUTURE_TRANSITION } from '../lib/motion'

export default function WishlistToast() {
  const { feedback, undoLastRemoval, dismissFeedback } = useWishlist()
  const reduce = useReducedMotion()

  let message = ''
  if (feedback?.type === 'saved') message = `Saved ${feedback.label}`
  else if (feedback?.type === 'removed') message = `Removed ${feedback.label}`
  else if (feedback?.type === 'restored') message = `Restored ${feedback.label}`

  return (
    <div className="wl-toast-region" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {feedback && message && (
          <motion.div
            key={`${feedback.type}-${feedback.slug}`}
            className="wl-toast"
            role="status"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 8 }}
            transition={reduce ? { duration: 0 } : COUTURE_TRANSITION.micro}
          >
            <span className="wl-toast__msg">{message}</span>
            {feedback.canUndo && (
              <button type="button" className="wl-toast__undo" onClick={undoLastRemoval}>
                <RotateCcw size={13} aria-hidden="true" /> Undo
              </button>
            )}
            <button
              type="button"
              className="wl-toast__close"
              onClick={dismissFeedback}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
