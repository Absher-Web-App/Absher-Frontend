import { useEffect, useRef } from 'react'
import './ScrollRider.css'

/** A delivery rider on a bike, drawn facing right; CSS turns it to face its direction of travel. */
function RiderIcon() {
  return (
    <svg className="scroll-rider-icon" viewBox="0 0 64 40" fill="none" aria-hidden="true">
      {/* Speed lines trail behind the bike while it moves. */}
      <g className="scroll-rider-speed" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M2 16h9M5 21h8M1 26h9" />
      </g>

      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {/* Wheels: the rim stays still, the spokes turn. */}
        <circle cx="20" cy="31" r="7.5" />
        <circle cx="50" cy="31" r="7.5" />
        <g className="scroll-rider-spokes" strokeWidth="1.3">
          <path d="M20 24.5v13M13.5 31h13" />
        </g>
        <g className="scroll-rider-spokes" strokeWidth="1.3">
          <path d="M50 24.5v13M43.5 31h13" />
        </g>

        {/* Frame and handlebar. */}
        <path d="M20 31 32 31 28 19M32 31 45 19 50 31M28 19h17M45 19l-1-4h4" />

        {/* Rider: leg, body and arm. */}
        <g className="scroll-rider-body">
          <path d="M28 18 34 11M33 11l11 3M28 18l7 4-3 9" strokeWidth="3.2" />
          <circle cx="37" cy="6" r="3.6" fill="currentColor" stroke="none" />
          {/* Cap brim and backpack in the brand lime. */}
          <path d="M37.5 3.4h6" stroke="#85dd6f" strokeWidth="1.8" />
          <rect x="24.5" y="6.5" width="6" height="9.5" rx="1.6" transform="rotate(-38 27.5 11.25)"
            fill="#85dd6f" stroke="none" />
        </g>
      </g>
    </svg>
  )
}

/**
 * A line along the bottom of the header that fills as the page scrolls, with the rider
 * riding on it. Decorative only: screen readers skip it.
 */
export function ScrollRider() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    let frame = 0
    let stopTimer = 0
    let lastY = window.scrollY

    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      element.style.setProperty('--scroll-progress', progress.toFixed(4))
    }

    const onScroll = () => {
      const y = window.scrollY
      if (y !== lastY) element.dataset.direction = y > lastY ? 'forward' : 'back'
      lastY = y
      // Wheels spin and speed lines show only while the page is moving.
      element.dataset.moving = 'true'
      window.clearTimeout(stopTimer)
      stopTimer = window.setTimeout(() => { delete element.dataset.moving }, 180)
      if (typeof window.requestAnimationFrame !== 'function') update()
      else if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
      window.clearTimeout(stopTimer)
    }
  }, [])

  return (
    <div ref={ref} className="scroll-rider" data-direction="forward" aria-hidden="true">
      <div className="scroll-rider-line" />
      <div className="scroll-rider-rider"><RiderIcon /></div>
    </div>
  )
}
