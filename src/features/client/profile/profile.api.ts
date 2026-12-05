import { z } from 'zod'
import { appConfig } from '../../../app/config'
import { ApiError } from '../../../shared/api/apiError'
import { authenticatedRequest } from '../../auth/session'

const clientAccountSchema = z.object({
  id: z.string().min(1),
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  avatarUrl: z.string().nullish(),
  createdAt: z.string(),
})

export type ClientAccount = z.infer<typeof clientAccountSchema>

/** The signed-in client's own details, from GET /users/me. */
export async function getClientAccount(clientId: string, signal: AbortSignal): Promise<ClientAccount> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    return {
      id: clientId,
      fullName: 'عميل تجريبي',
      email: 'client@example.test',
      phone: '+966500000001',
      city: 'الرياض',
      avatarUrl: null,
      createdAt: '2026-01-15T09:00:00.000Z',
    }
  }
  const parsed = clientAccountSchema.safeParse(await authenticatedRequest<unknown>('/users/me', { signal }))
  if (!parsed.success || parsed.data.id !== clientId) {
    throw new ApiError('The gateway returned an invalid client account.', { kind: 'invalid-response' })
  }
  return parsed.data
}
