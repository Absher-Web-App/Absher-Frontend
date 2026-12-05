import { useLang } from '../../../shared/i18n/i18n'
import { useFavorites, type FavoriteInput } from './favorites.store'
import './Favorites.css'

export const HeartIcon = ({ filled = false, size = 20 }: { filled?: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" />
  </svg>
)

/**
 * Adds a provider to the client's favorites or removes them. "icon" is a round button for cards;
 * "label" also says what it does, for profile pages and the profile popup.
 */
export function FavoriteButton({ provider, variant = 'icon', className = '' }: {
  provider: FavoriteInput
  variant?: 'icon' | 'label'
  className?: string
}) {
  const { tr } = useLang()
  const favorites = useFavorites()
  if (!favorites.available) return null
  const saved = favorites.has(provider.id)
  const name = provider.displayName
  const label = saved
    ? tr(`إزالة ${name} من المفضلة`, `Remove ${name} from favorites`)
    : tr(`إضافة ${name} إلى المفضلة`, `Add ${name} to favorites`)
  return (
    <button type="button" className={`favorite-button favorite-button--${variant} ${className}`.trim()}
      aria-pressed={saved} aria-label={variant === 'icon' ? label : undefined} title={variant === 'icon' ? label : undefined}
      onClick={() => favorites.toggle(provider)}>
      <HeartIcon filled={saved} />
      {variant === 'label' && <span>{saved ? tr('في المفضلة', 'In favorites') : tr('إضافة إلى المفضلة', 'Add to favorites')}</span>}
    </button>
  )
}
