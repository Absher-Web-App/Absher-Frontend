import type { ReactNode } from 'react'

function Icon({ children, size = 20, filled = false, className }: {
  children: ReactNode
  size?: number
  filled?: boolean
  className?: string
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const starPath = 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z'

export const StarIcon = ({ filled = false, size }: { filled?: boolean; size?: number }) => (
  <Icon filled={filled} size={size}><path d={starPath} /></Icon>
)

export const ShieldIcon = () => (
  <Icon>
    <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z" />
    <path d="m9 12 2 2 4-4" />
  </Icon>
)

export const UsersIcon = () => (
  <Icon filled>
    <circle cx="9" cy="8" r="3.2" />
    <circle cx="17" cy="9" r="2.4" />
    <path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5Z" />
    <path d="M15.5 19c0-2-.6-3.6-1.7-4.7.8-.5 1.9-.8 3.2-.8 2.6 0 4 1.7 4 4.2V19Z" />
  </Icon>
)

/** Points left, which is "forward" on an RTL page. */
/** Points forward: left in Arabic, right in English. */
export const ArrowIcon = () => (
  <Icon className="flip-ltr"><path d="M19 12H5m6-6-6 6 6 6" /></Icon>
)

export const MenuIcon = ({ open }: { open: boolean }) => (
  <Icon size={24}>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</Icon>
)

export const GlobeIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
  </Icon>
)

export const MailIcon = () => (
  <Icon><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6 8.5 7 8.5-7" /></Icon>
)

export const YoutubeIcon = () => (
  <Icon><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10 9.5 4.5 2.5-4.5 2.5Z" /></Icon>
)

export const FacebookIcon = () => (
  <Icon><path d="M14.5 21v-8h2.7l.4-3.2h-3.1V7.9c0-.9.3-1.6 1.6-1.6h1.6V3.5a22 22 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.3H8.6V13h2.7v8" /></Icon>
)

export const InstagramIcon = () => (
  <Icon><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" strokeWidth="2.4" /></Icon>
)
