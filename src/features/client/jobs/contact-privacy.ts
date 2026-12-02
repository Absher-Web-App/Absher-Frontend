import type { QueryClient } from '@tanstack/react-query'
import type { JobLifecyclePost } from './jobs.types'

export function installClientContactPrivacy(client: QueryClient) {
  return client.getQueryCache().subscribe(event => {
    if (event.type !== 'updated' || event.action.type !== 'error') return
    const key = event.query.queryKey
    if (key[0] !== 'client' || key[4] !== 'lifecycle') return
    const post = event.query.state.data as JobLifecyclePost | undefined
    if (post?.providerContact) event.query.setState({ data: { ...post, providerContact: null } })
  })
}
