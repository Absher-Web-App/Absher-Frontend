/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Absher API gateway, e.g. http://localhost:8080/v1 (no trailing slash). */
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
