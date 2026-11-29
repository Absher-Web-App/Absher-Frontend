import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { cancelOpenPost, getMyPosts, getOwnedPost } from './posts.api'

function useClientId() {
  const session = useSession()
  return session.status === 'authenticated' && session.user.role === 'client' ? session.user.id : ''
}

export function useMyPosts() {
  const clientId = useClientId()
  return useQuery({
    queryKey: queryKeys.clientPostList(clientId),
    enabled: Boolean(clientId),
    queryFn: ({ signal }) => getMyPosts(clientId, signal),
  })
}

export function usePostDetails(postId: string | undefined) {
  const clientId = useClientId()
  return useQuery({
    queryKey: queryKeys.clientPost(clientId, postId ?? ''),
    enabled: Boolean(clientId && postId),
    queryFn: ({ signal }) => getOwnedPost(clientId, postId ?? '', signal),
  })
}

export function useCancelOpenPost() {
  const clientId = useClientId()
  const cache = useQueryClient()
  return useMutation({
    mutationFn: (postId: string) => cancelOpenPost(clientId, postId),
    onMutate: () => clientId,
    retry: false,
    onSettled: async (_data, _error, postId, owner) => {
      if (!owner) return
      const detailKey = queryKeys.clientPost(owner, postId)
      // Reopening an inactive detail must fetch its status before mounting job actions.
      cache.removeQueries({ queryKey: detailKey, type: 'inactive', exact: true })
      await Promise.all([
        cache.invalidateQueries({ queryKey: queryKeys.clientPosts(owner) }),
        cache.invalidateQueries({ queryKey: detailKey }),
        cache.invalidateQueries({ queryKey: queryKeys.postOffers(owner, postId) }),
      ])
    },
  })
}
