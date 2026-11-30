export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const

export const SPRING_SOFT = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
} as const

export const TRANSITION_FAST = {
  duration: 0.18,
  ease: EASE_EDITORIAL,
} as const

export const TRANSITION_STANDARD = {
  duration: 0.24,
  ease: EASE_EDITORIAL,
} as const
