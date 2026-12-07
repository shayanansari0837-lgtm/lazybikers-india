import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'
import { getProduct } from '../data/products'
import { BUSINESS } from '../data/business'

// Floating "Chat with us" WhatsApp button, bottom-right on every shop page.
// On a product page the message names that product, so the shop knows what the customer is asking about.
export default function WhatsAppButton() {
  const { pathname } = useLocation()
  const { open: cartOpen } = useCart()
  const { products } = useProducts()
  const [hint, setHint] = useState(false)

  // Show the "Chat with us" label once per visit, a few seconds after the page opens.
  useEffect(() => {
    if (sessionStorage.getItem('lb-wa-hint')) return
    const show = setTimeout(() => setHint(true), 4000)
    const hide = setTimeout(() => {
      setHint(false)
      sessionStorage.setItem('lb-wa-hint', '1')
    }, 10000)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [])

  if (!BUSINESS.whatsapp || cartOpen || pathname.startsWith('/checkout')) return null

  const slug = pathname.match(/^\/product\/([^/]+)/)?.[1]
  const product = slug && getProduct(products, slug)
  const text = product
    ? `Hi Lazy Bikers, I'm interested in ${product.name}. Is it available?\n${window.location.origin}/product/${product.slug}`
    : 'Hi Lazy Bikers, I have a question.'
  const href = `https://wa.me/91${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`

  return (
    <div className="wa-float">
      {hint && <span className="wa-hint" role="status">Chat with us 👋</span>}
      <a href={href} target="_blank" rel="noreferrer" className="wa-btn" aria-label="Chat with us on WhatsApp"
        onClick={() => setHint(false)}>
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
          <path fill="#fff" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.5L3.3 28.8l6.5-1.7A12.7 12.7 0 1 0 16 3.2Zm0 23.2a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.5 10.5 0 1 1 16 26.4Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.6 8.6 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.6.7.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.3Z" />
        </svg>
      </a>
    </div>
  )
}
