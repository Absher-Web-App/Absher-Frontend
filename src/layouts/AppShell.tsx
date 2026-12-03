import type { ReactNode } from 'react'
import { LandingFooter } from '../features/landing/components/LandingFooter'
import '../pages/public/LandingPage.css'
import '../pages/client/ClientHomePage.css'
import './AppShell.css'

/**
 * Page frame shared by the client, provider and public layouts: the brand header,
 * a content column styled by AppShell.css, and the landing footer.
 * Pages keep plain semantic markup (h1, sections, lists, tables, forms) and inherit the design.
 */
export function AppShell({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className="landing client-home app-shell" dir="rtl" lang="ar" id="top">
      {header}
      <main className="landing-container app-page">
        {children}
      </main>
      <LandingFooter />
    </div>
  )
}
