import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import logoImage from '../../../assets/auth/logo.webp'
import { landingLinks, navSections } from '../landingContent'
import { MenuIcon } from './LandingIcons'
import { ScrollRider } from './ScrollRider'

/** Tracks which landing section is currently under the pinned header. */
function useActiveSection(ids: readonly string[], enabled: boolean) {
  const [active, setActive] = useState(ids[0])

  useEffect(() => {
    if (!enabled) return
    let frame = 0
    const update = () => {
      frame = 0
      const header = document.querySelector('.landing-header')
      const line = (header?.getBoundingClientRect().bottom ?? 0) + window.innerHeight * 0.25
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let current = ids[0]
      if (atBottom) {
        current = ids[ids.length - 1]
      } else {
        for (const id of ids) {
          const element = document.getElementById(id)
          if (element && element.getBoundingClientRect().top <= line) current = id
        }
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ids, enabled])

  return enabled ? active : undefined
}

const sectionIds = navSections.map(section => section.id)

/** Pass `sectionBase` ("/") when the header sits on a page other than the landing page. */
export function LandingHeader({ sectionBase = '' }: { sectionBase?: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  const activeSection = useActiveSection(sectionIds, !sectionBase)

  return (
    <header className="landing-header landing-container">
      {/* Section links go through the router; the landing page scrolls to them smoothly. */}
      <Link className="landing-logo" to={{ pathname: '/', hash: sectionBase ? '' : '#top' }} aria-label="أبشر - الرئيسية">
        <img src={logoImage} alt="" width={117} height={56} />
      </Link>

      <button
        className="landing-menu-button"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="landing-nav"
        aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
        onClick={() => setMenuOpen(open => !open)}
      >
        <MenuIcon open={menuOpen} />
      </button>

      <div id="landing-nav" className="landing-nav-panel" data-open={menuOpen || undefined}>
        <nav aria-label="أقسام الصفحة">
          <ul className="landing-nav">
            {navSections.map(section => (
              <li key={section.id}>
                <Link
                  to={{ pathname: '/', hash: '#' + section.id }}
                  aria-current={section.id === activeSection ? 'location' : undefined}
                  onClick={closeMenu}
                >
                  {section.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="landing-header-actions">
          <Link className="landing-button landing-button-navy" to={landingLinks.requestService}>اطلب خدمة</Link>
          <Link className="landing-button landing-button-green landing-join-provider" to={landingLinks.joinAsProvider}>انضم كمزود خدمة</Link>
        </div>
      </div>
      <ScrollRider />
    </header>
  )
}
