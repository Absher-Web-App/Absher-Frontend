import type { ReactNode } from 'react'
import { LandingFooter } from '../features/landing/components/LandingFooter'
import '../pages/public/LandingPage.css'
import '../pages/client/ClientHomePage.css'
import './AppShell.css'
import './AppParts.css'

/**
 * Page frame shared by the client, provider and public layouts: the brand header,
 * the page and the landing footer. Pages open with <PageHero> and put their content
 * in <PageBody> (see PageParts.tsx); AppShell.css styles both.
 */
export function AppShell({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className="landing client-home app-shell" dir="rtl" lang="ar" id="top">
      {header}
      <main className="app-page">
        {children}
      </main>
      <LandingFooter />
    </div>
  )
}
