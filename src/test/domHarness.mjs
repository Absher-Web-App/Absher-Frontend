import { JSDOM } from 'jsdom'
import { createServer } from 'vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement, act, useSyncExternalStore } from 'react'

export async function domHarness(t, { mock = true, path = '/' } = {}) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://absher.test' + path })
  const originals = new Map()
  const globals = { window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement,
    FormData: dom.window.FormData, sessionStorage: dom.window.sessionStorage, IS_REACT_ACT_ENVIRONMENT: true }
  for (const [key, value] of Object.entries(globals)) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true })
  }
  const originalFetch = globalThis.fetch
  const server = await createServer({ configFile: false, envDir: false, appType: 'custom', logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, watch: null, ws: false },
    define: { 'import.meta.env.DEV': String(mock), 'import.meta.env.VITE_USE_MOCK_API': JSON.stringify(String(mock)), 'import.meta.env.VITE_SHOW_DEV_TOOLS': JSON.stringify(String(mock)),
      'import.meta.env.VITE_API_BASE_URL': '""', 'import.meta.env.VITE_MOCK_SESSION': '""' } })
  const load = path => server.ssrLoadModule('/src/' + path)
  const session = await load('features/auth/session.ts')
  const { SessionContext } = await load('app/providers/session.ts')
  const { subscribeSessionCache } = await load('app/providers/sessionCache.ts')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } })
  const unsubscribe = subscribeSessionCache(client)
  function Shell({ children }) {
    const value = useSyncExternalStore(session.subscribeSession, session.getSession)
    return createElement(QueryClientProvider, { client }, createElement(SessionContext, { value }, children))
  }
  const { createRoot } = await import('react-dom/client')
  const container = dom.window.document.getElementById('root')
  const root = createRoot(container)
  t.after(async () => {
    await act(async () => { root.unmount(); await server.close() })
    unsubscribe(); client.clear(); dom.window.close()
    globalThis.fetch = originalFetch
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  async function render(Component, props = {}) { await act(async () => root.render(createElement(Shell, null, createElement(Component, props)))) }
  const find = selector => container.querySelector(selector)
  async function fill(selector, value) {
    const element = find(selector)
    if (!element) throw new Error('Missing input: ' + selector)
    const prototype = element.tagName === 'TEXTAREA' ? dom.window.HTMLTextAreaElement.prototype
      : element.tagName === 'SELECT' ? dom.window.HTMLSelectElement.prototype : dom.window.HTMLInputElement.prototype
    await act(async () => {
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value)
      element.dispatchEvent(new dom.window.Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    })
  }
  async function click(selector) { await act(async () => { const element = find(selector); if (!element) throw new Error('Missing: ' + selector); element.click() }) }
  async function submit(selector = 'form') { await act(async () => find(selector).requestSubmit()) }
  async function waitFor(predicate) {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (predicate()) return
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)) })
    }
    throw new Error('Condition not reached. Rendered text: ' + container.textContent)
  }
  async function providerLogin() {
    const { mockAuth } = await load('mocks/auth.ts')
    mockAuth.register('provider')
    await act(async () => session.signIn({ email: 'demo@example.test', password: 'password' }))
  }
  return { dom, load, session, client, container, find, render, fill, click, submit, waitFor, providerLogin, act }
}
