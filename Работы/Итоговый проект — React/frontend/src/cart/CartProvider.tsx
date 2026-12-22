import type { ReactNode } from 'react'
import { CartContext, useCartState } from './useCart'

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useCartState()
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>
}
