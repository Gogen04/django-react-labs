import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { AuthContext } from './useAuth'
import { meQuery } from './session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery(meQuery())
  return <AuthContext.Provider value={data ?? null}>{children}</AuthContext.Provider>
}
