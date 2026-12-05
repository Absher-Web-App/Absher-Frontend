import { useLang } from '../../../shared/i18n/i18n'
import { heroStats } from '../landingContent'
import { ShieldIcon, StarIcon, UsersIcon } from './LandingIcons'

const statIcons = { star: <StarIcon />, shield: <ShieldIcon />, users: <UsersIcon /> }

/** The trust figures shown under the client and provider heroes, two per row. */
export function HeroStats() {
  const { t } = useLang()
  return (
    <ul className="landing-stats client-hero-stats">
      {heroStats.map(stat => <li key={stat.icon}>{statIcons[stat.icon]}{t(stat.label)}</li>)}
    </ul>
  )
}
