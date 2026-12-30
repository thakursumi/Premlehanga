import { motion, useReducedMotion } from 'motion/react'
import { getRevealProps } from '../lib/motion'

export default function Reveal({ children, className = '', delay = 0, as: Component = 'div' }) {
  const reduce = useReducedMotion()
  const MotionComponent = motion[Component] || motion.div
  return (
    <MotionComponent className={className} {...getRevealProps(reduce, delay)}>
      {children}
    </MotionComponent>
  )
}
