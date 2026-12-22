import { createContext, useContext } from 'react'
import type { Me } from '../api/client'

export const AuthContext = createContext<Me | null>(null)

export function useAuth() {
  return useContext(AuthContext)
}
