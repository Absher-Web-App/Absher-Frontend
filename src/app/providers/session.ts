import { createContext, useContext } from 'react'
import type { Session } from '../../features/auth/auth.types'

export const SessionContext = createContext<Session>({ status: 'guest' })

export function useSession() {
  return useContext(SessionContext)
}
