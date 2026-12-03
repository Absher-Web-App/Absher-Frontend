/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Absher API gateway, e.g. http://localhost:8080/v1 (no trailing slash). */
  readonly VITE_API_BASE_URL: string
  /** Optional URL of the public Absher website, used by the "back to home" link on the login page. */
  readonly VITE_PUBLIC_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** True only for an explicitly enabled development server or demo build. */
declare const __DASHBOARD_DEMO__: boolean
