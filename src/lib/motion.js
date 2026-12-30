/**
 * Prem Lehanga Studio — Global Couture Motion Language
 * Slow, poised, cinematic transitions calibrated for high-fashion editorial pacing.
 * Always respect `prefers-reduced-motion` at the component level via `useReducedMotion()`.
 */

export const COUTURE_EASE = [0.22, 1, 0.36, 1]
export const COUTURE_EASE_SOFT = [0.2, 0.65, 0.25, 1]
export const COUTURE_EASE_EXIT = [0.4, 0, 1, 1]

export const COUTURE_DURATION = {
  instant: 0,
  micro: 0.2,
  fast: 0.28,
  base: 0.42,
  editorial: 0.65,
  image: 0.9,
}

export const COUTURE_TRANSITION = {
  micro: { duration: COUTURE_DURATION.micro, ease: COUTURE_EASE },
  page: { duration: 0.34, ease: COUTURE_EASE },
  reveal: { duration: COUTURE_DURATION.editorial, ease: COUTURE_EASE_SOFT },
  modal: { duration: 0.26, ease: COUTURE_EASE },
  modalPanel: { duration: 0.38, ease: COUTURE_EASE },
  drawer: { duration: 0.4, ease: COUTURE_EASE },
}

export const COUTURE_VIEWPORT = {
  once: true,
  amount: 0.12,
}

export function getRevealProps(reduce, delay = 0) {
  return {
    initial: reduce ? false : { opacity: 0, y: 18 },
    whileInView: reduce ? undefined : { opacity: 1, y: 0 },
    viewport: COUTURE_VIEWPORT,
    transition: { ...COUTURE_TRANSITION.reveal, delay: reduce ? 0 : delay },
  }
}

export function getPageTransitionProps(reduce) {
  return {
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? undefined : { opacity: 0, y: -4 },
    transition: { ...COUTURE_TRANSITION.page, duration: reduce ? 0 : COUTURE_TRANSITION.page.duration },
  }
}
