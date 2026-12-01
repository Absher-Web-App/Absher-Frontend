import { defineConfig } from '@hey-api/openapi-ts'

/**
 * Generates TypeScript TYPES ONLY from openapi.yaml (no SDK, no HTTP client).
 * HTTP is handled by our own Axios client in src/api/client.ts.
 * Adjust `input` if openapi.yaml lives elsewhere relative to this repo.
 * Run: npm run generate:api
 */
export default defineConfig({
  input: './openapi.yaml',
  output: 'src/api/generated',
  plugins: ['@hey-api/typescript'],
})
