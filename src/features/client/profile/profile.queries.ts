import { useQuery } from '@tanstack/react-query'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { getClientAccount } from './profile.api'

export function useClientAccount() {
  const session = useSession()
  const clientId = session.status === 'authenticated' && session.user.role === 'client' ? session.user.id : ''
  return useQuery({
    queryKey: [...queryKeys.client(clientId), 'account'],
    queryFn: ({ signal }) => getClientAccount(clientId, signal),
    enabled: Boolean(clientId),
  })
}
