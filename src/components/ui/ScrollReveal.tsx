import type { ReactNode } from 'react'
import { useScrollReveal } from '../../lib/useScrollReveal'

type Direction = 'up' | 'down' | 'left' | 'right'

const transforms: Record<Direction, string> = {
  up: 'translate-y-8',
  down: '-translate-y-8',
  left: 'translate-x-8',
  right: '-translate-x-8',
}

export default function ScrollReveal({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}: {
  children: ReactNode
  direction?: Direction
  delay?: number
  className?: string
}) {
  const { ref, visible } = useScrollReveal(0.12)

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-x-0 translate-y-0' : `opacity-0 ${transforms[direction]}`
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}
