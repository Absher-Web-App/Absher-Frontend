import { useId, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { heroImages } from './heroImages'
import { StarIcon } from '../features/landing/components/LandingIcons'
import { useLang } from '../shared/i18n/i18n'

/*
 * Building blocks for the inner pages (inside AppShell). They reuse the classes of the
 * Figma-designed pages (client-hero, client-request, client-badge, landing-button) so
 * every page shares one look; the extra rules live in AppShell.css under "Designed parts".
 */

type HeroProps = {
  title: ReactNode
  subtitle?: ReactNode
  image?: string
  back?: { to: string; label: string }
  actions?: ReactNode
  children?: ReactNode
}

/** The navy photo banner the designed pages open with, a little shorter for inner pages. */
export function PageHero({ title, subtitle, image = heroImages.client, back, actions, children }: HeroProps) {
  const id = useId()
  return (
    <section className="client-hero app-hero" style={{ '--client-hero-image': `url(${image})` } as CSSProperties} aria-labelledby={id}>
      <div className="landing-container client-hero-inner app-hero-inner">
        {back && (
          <Link className="app-hero-back" to={back.to}>
            <span className="flip-ltr" style={{ display: 'inline-block' }} aria-hidden="true">→</span> {back.label}
          </Link>
        )}
        <h1 id={id} className="app-hero-title">{title}</h1>
        {subtitle && <p className="app-hero-subtitle">{subtitle}</p>}
        {actions && <div className="app-hero-actions">{actions}</div>}
        {children}
      </div>
    </section>
  )
}

/** The content column under the hero. */
export function PageBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`landing-container app-body ${className}`.trim()}>{children}</div>
}

/** A section heading in the landing style, with an optional link or button on the other side. */
export function SectionHead({ id, title, action }: { id?: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="app-section-head">
      <h2 id={id} className="landing-title app-section-title">{title}</h2>
      {action}
    </div>
  )
}

export type Tone = 'active' | 'waiting' | 'completed' | 'cancelled' | 'expired'

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className="client-badge" data-tone={tone}>{children}</span>
}

/** A figure in a white card with a round icon, used in summaries. */
export function StatTile({ icon, label, value, hint, tone = 'navy' }: {
  icon: ReactNode; label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: 'navy' | 'lime' | 'sky' | 'amber'
}) {
  return (
    <div className="app-stat" data-tone={tone}>
      <span className="app-stat-icon">{icon}</span>
      <div className="app-stat-text">
        <span className="app-stat-label">{label}</span>
        <strong className="app-stat-value">{value}</strong>
        {hint && <small className="app-stat-hint">{hint}</small>}
      </div>
    </div>
  )
}

/** The dashed box the designed pages use for empty and error states. */
export function EmptyState({ icon, title, children, role }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; role?: 'alert' | 'status' }) {
  return (
    <div className="client-requests-state app-empty" role={role}>
      {icon && <span className="app-empty-icon">{icon}</span>}
      <p className="app-empty-title">{title}</p>
      {children}
    </div>
  )
}

/** Previous / next with the page count between them. */
export function Pager({ page, totalPages, onChange, busy = false, note }: {
  page: number; totalPages: number; onChange: (page: number) => void; busy?: boolean; note?: ReactNode
}) {
  const { tr } = useLang()
  return (
    <nav className="app-pager" aria-label={tr('التنقل بين الصفحات', 'Pagination')}>
      <button type="button" className="app-pager-button" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <span className="flip-ltr" style={{ display: 'inline-block' }} aria-hidden="true">→</span> {tr('السابق', 'Previous')}
      </button>
      <span className="app-pager-info">
        {tr('صفحة', 'Page')} <strong>{page}</strong> {tr('من', 'of')} <strong>{totalPages}</strong>
        {note && <small> · {note}</small>}
        {busy && <small> · {tr('جارٍ التحديث…', 'Updating…')}</small>}
      </span>
      <button type="button" className="app-pager-button" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {tr('التالي', 'Next')} <span className="flip-ltr" style={{ display: 'inline-block' }} aria-hidden="true">←</span>
      </button>
    </nav>
  )
}

/** Five stars filled up to the rating (decorative; the number is shown next to it). */
export function Stars({ rating }: { rating: number }) {
  return (
    <span className="app-stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map(star => <StarIcon key={star} size={18} filled={rating >= star - 0.25} />)}
    </span>
  )
}

/** Round button that reloads a section. */
export function RefreshButton({ onClick, busy, label }: { onClick: () => void; busy: boolean; label?: string }) {
  const { tr } = useLang()
  return (
    <button type="button" className="app-refresh" disabled={busy} onClick={onClick}>
      <RefreshIcon spinning={busy} />
      {busy ? tr('جارٍ التحديث…', 'Updating…') : label ?? tr('تحديث', 'Refresh')}
    </button>
  )
}

/* Icons, drawn on the same 24px grid and stroke as LandingIcons. */

function Icon({ children, size = 22 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const BriefcaseIcon = () => <Icon><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12.5h18" /></Icon>
export const TagIcon = () => <Icon><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z" /><circle cx="8" cy="8" r="1.5" /></Icon>
export const WalletIcon = () => <Icon><path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12" /><path d="M16 13.5h2" /></Icon>
export const ClockIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
export const SearchIcon = () => <Icon><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon>
export const UserIcon = () => <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></Icon>
export const PhoneIcon = () => <Icon size={20}><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2" /></Icon>
export const HomeIcon = () => <Icon size={20}><path d="M3 11 12 4l9 7M5 10v10h14V10" /></Icon>
export const CheckIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></Icon>
export const ReceiptIcon = () => <Icon><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" /><path d="M9 8h6M9 12h6M9 16h3" /></Icon>
export const RoadIcon = () => <Icon><path d="M5 21 9 3M19 21 15 3M12 5v2M12 11v2M12 17v2" /></Icon>
export const ToolIcon = () => <Icon><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4Z" /></Icon>
export const InfoIcon = () => <Icon size={20}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Icon>

export const RefreshIcon = ({ spinning = false }: { spinning?: boolean }) => (
  <svg className={spinning ? 'app-spin' : undefined} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" />
  </svg>
)
