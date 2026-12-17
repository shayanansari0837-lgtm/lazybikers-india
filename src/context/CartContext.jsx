/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { visitorId } from '../lib/visitor'
import { trackAddToCart } from '../lib/analytics'
import { isSoldOut } from '../data/products'

const CartContext = createContext(null)

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('lb-cart')) || []
  } catch {
    return []
  }
}

const cartPayload = (items) => items.map((i) => ({ id: i.id, qty: i.qty, variant: i.variant }))

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState(null) // last product added, for the "Added to cart" message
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

  // Adds to the cart without opening it. A short "Added to cart" message shows instead,
  // unless `quiet` (Buy it now goes straight to checkout).
  function addItem(product, variant = null, qty = 1, { quiet = false } = {}) {
    const key = product.id + '|' + (variant || '')
    const info = { name: product.name, image: product.images?.[0], at: Date.now() }
    // Products with a stock number: the cart never holds more than is left (all sizes together).
    if (product.stock != null) {
      const inCart = items.filter((i) => i.id === product.id).reduce((n, i) => n + i.qty, 0)
      const room = Math.max(0, product.stock - inCart)
      if (isSoldOut(product) || room === 0) {
        if (!quiet) setAdded({ ...info, note: isSoldOut(product) ? 'Sorry, this is sold out' : `Only ${product.stock} available, already in your cart`, warn: true })
        return 0
      }
      if (qty > room) {
        info.note = `Only ${product.stock} available`
        qty = room
      }
    }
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
    if (!quiet) setAdded(info)
    trackAddToCart(product, variant, qty)
    return qty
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
    <CartContext.Provider value={{ items, count, subtotal, addItem, updateQty, clearCart, saveContact, open, setOpen, added, setAdded }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
