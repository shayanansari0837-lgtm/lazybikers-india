/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

const CartContext = createContext(null)

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('lb-cart')) || []
  } catch {
    return []
  }
}

// Anonymous id for this browser, so the shop owner can see saved carts in the admin.
function visitorId() {
  try {
    let id = localStorage.getItem('lb-visitor')
    if (!id || !/^[a-z0-9]{16,40}$/.test(id)) {
      id = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 32)
      localStorage.setItem('lb-visitor', id)
    }
    return id
  } catch {
    return null
  }
}

const cartPayload = (items) => items.map((i) => ({ id: i.id, qty: i.qty, variant: i.variant }))

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)
  const [open, setOpen] = useState(false)
  const synced = useRef(null) // last cart sent to the database (JSON string)

  useEffect(() => {
    try {
      localStorage.setItem('lb-cart', JSON.stringify(items))
    } catch {
      /* storage unavailable */
    }
  }, [items])

  // Save the cart to the database a moment after it changes.
  useEffect(() => {
    if (!supabase) return
    const payload = JSON.stringify(cartPayload(items))
    if (synced.current === null) {
      // First run on page load: an empty cart only needs sending if one was saved before.
      const wasSaved = localStorage.getItem('lb-cart-saved') === '1'
      if (!items.length && !wasSaved) { synced.current = payload; return }
    } else if (payload === synced.current) {
      return
    }
    const t = setTimeout(async () => {
      const id = visitorId()
      if (!id) return
      const { error } = await supabase.rpc('save_cart', { p_visitor: id, p_cart: JSON.parse(payload) })
      if (!error) {
        synced.current = payload
        try { localStorage.setItem('lb-cart-saved', items.length ? '1' : '0') } catch { /* ignore */ }
      }
    }, 1500)
    return () => clearTimeout(t)
  }, [items])

  // Called by the checkout page once the customer has typed a valid phone number.
  const saveContact = useCallback(async (contact) => {
    const id = visitorId()
    if (!supabase || !id || !items.length) return
    await supabase.rpc('save_cart', { p_visitor: id, p_cart: cartPayload(items), p_contact: contact })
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
    <CartContext.Provider value={{ items, count, subtotal, addItem, updateQty, clearCart, saveContact, open, setOpen }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
