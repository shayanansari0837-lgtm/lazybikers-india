/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('lb-cart')) || []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem('lb-cart', JSON.stringify(items))
    } catch {
      /* storage unavailable */
    }
  }, [items])

  function addItem(product, variant = null, qty = 1) {
    const key = product.id + '|' + (variant || '')
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i))
      }
      return [
        ...prev,
        { key, id: product.id, slug: product.slug, name: product.name, price: product.price, image: product.images[0], variant, qty },
      ]
    })
    setOpen(true)
  }

  function updateQty(key, qty) {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, qty } : i))
    )
  }

  const clearCart = () => setItems([])

  const count = items.reduce((n, i) => n + i.qty, 0)
  const subtotal = items.reduce((n, i) => n + i.qty * i.price, 0)

  return (
    <CartContext.Provider value={{ items, count, subtotal, addItem, updateQty, clearCart, open, setOpen }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
