import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { supabase } from '../lib/supabase'
import { gaBeginCheckout, gaPurchase, trackCheckoutDetails, trackOrder } from '../lib/analytics'
import { cartStockIssues, formatPrice } from '../data/products'
import { useProducts } from '../context/ProductsContext'
import { DELIVERY_NOTE, STATES, shippingFor } from '../data/shop'
import { CheckIcon, ShieldIcon, TruckIcon } from '../components/Icons'
import OrderSteps from '../components/OrderSteps'
import { rememberOrder } from '../lib/myOrders'
import './Checkout.css'

const SAVED_KEY = 'lb-checkout-details'
const EMPTY = {
  name: '', phone: '', email: '',
  pincode: '', city: '', state: '', address1: '', address2: '', landmark: '',
  wantsGst: false, gstin: '', business: '',
  note: '',
}

function loadSaved() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(SAVED_KEY)) }
  } catch {
    return EMPTY
  }
}

function validate(f) {
  const e = {}
  if (f.name.trim().length < 2) e.name = 'Please enter your full name'
  if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit mobile number'
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address'
  if (!/^[1-9]\d{5}$/.test(f.pincode)) e.pincode = 'Enter a valid 6-digit pincode'
  if (!f.city.trim()) e.city = 'Enter your city'
  if (!f.state) e.state = 'Select your state'
  if (f.address1.trim().length < 3) e.address1 = 'Enter your house / flat number and building'
  if (f.address2.trim().length < 3) e.address2 = 'Enter your street, area or locality'
  if (f.wantsGst && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(f.gstin.trim().toUpperCase())) e.gstin = 'Enter a valid 15-character GSTIN'
  return e
}

export default function Checkout() {
  const { items, subtotal, setOpen, clearCart, saveContact, updateQty } = useCart()
  const { products, reload: reloadProducts } = useProducts()
  const stockIssues = cartStockIssues(items, products)
  const hasStockIssue = Object.keys(stockIssues).length > 0
  const [f, setF] = useState(loadSaved)
  const [errors, setErrors] = useState({})
  const [pinState, setPinState] = useState('') // '', 'loading', 'found', 'notfound'
  const [placing, setPlacing] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [placed, setPlaced] = useState(null) // { number, total, phone, at }
  const formRef = useRef(null)

  const shipping = shippingFor()
  const total = subtotal + shipping
  const count = items.reduce((n, i) => n + i.qty, 0)

  useEffect(() => {
    document.title = 'Checkout | Lazy Bikers India'
    setOpen(false)
  }, [setOpen])

  // Google Analytics: checkout opened (once, with the cart as it was on arrival)
  const checkoutSent = useRef(false)
  useEffect(() => {
    if (checkoutSent.current || !items.length) return
    checkoutSent.current = true
    gaBeginCheckout(items, total)
  }, [items, total])

  // Once a valid phone number is typed, save it with the cart so the shop can
  // help if the customer doesn't finish (the form tells them we may contact them).
  const detailsSent = useRef(false)
  const contactKey = /^[6-9]\d{9}$/.test(f.phone) ? [f.name.trim(), f.phone, f.email.trim(), f.city.trim()].join('|') : ''
  useEffect(() => {
    if (!contactKey || placed) return
    const [name, phone, email, city] = contactKey.split('|')
    const t = setTimeout(() => {
      saveContact({ name, phone, email, city })
      if (!detailsSent.current) { detailsSent.current = true; trackCheckoutDetails() } // analytics: once per checkout
    }, 1200)
    return () => clearTimeout(t)
  }, [contactKey, placed, saveContact])

  // Remember the customer's details on this device so they don't retype them.
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(f))
    } catch {
      /* storage unavailable */
    }
  }, [f])

  const set = (key, value) => {
    setF((prev) => ({ ...prev, [key]: value }))
    setOrderError('')
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  // Fill city & state from the pincode (free India Post lookup).
  async function lookupPincode(pin) {
    setPinState('loading')
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 7000)
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: ctrl.signal })
      clearTimeout(t)
      const data = await res.json()
      const po = data?.[0]?.Status === 'Success' ? data[0].PostOffice?.[0] : null
      if (!po) return setPinState('notfound')
      const state = STATES.find((s) => s.toLowerCase() === po.State.toLowerCase()) || ''
      setF((prev) => ({ ...prev, city: po.District || prev.city, state: state || prev.state }))
      setErrors((prev) => ({ ...prev, city: undefined, state: undefined }))
      setPinState('found')
    } catch {
      setPinState('') // service unavailable: customer types city/state themselves
    }
  }

  function onPincode(value) {
    const pin = value.replace(/\D/g, '').slice(0, 6)
    set('pincode', pin)
    if (pin.length === 6) lookupPincode(pin)
    else setPinState('')
  }

  async function submit(e) {
    e.preventDefault()
    if (placing) return
    const errs = validate(f)
    setErrors(errs)
    if (Object.keys(errs).length) {
      const first = formRef.current?.querySelector(`[name="${Object.keys(errs)[0]}"]`)
      first?.focus()
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    if (!supabase) return setOrderError('Ordering is temporarily unavailable. Please try again later.')
    if (hasStockIssue) return setOrderError('Some items in your cart are no longer available. Please check the order summary.')
    setPlacing(true)
    setOrderError('')
    const customer = { ...f, gstin: f.wantsGst ? f.gstin : '', business: f.wantsGst ? f.business : '' }
    delete customer.wantsGst
    const cart = items.map((i) => ({ id: i.id, qty: i.qty, variant: i.variant }))
    const { data, error } = await supabase.rpc('place_order', { p_customer: customer, p_cart: cart })
    setPlacing(false)
    if (error) {
      setOrderError(error.message || 'Could not place your order. Please try again.')
      // Someone else may have just bought it: refresh stock so the summary shows what to change.
      if (/sold|left/i.test(error.message || '')) reloadProducts()
      return
    }
    setPlaced({ number: data.order_number, total: Number(data.total), phone: f.phone, at: new Date().toISOString() })
    rememberOrder(data.order_number, f.phone) // so "Track your order" opens without typing the phone again
    trackOrder(data.order_number)
    gaPurchase(data.order_number, items, data.total, shipping)
    setF((prev) => ({ ...prev, note: '' }))
    clearCart()
    window.scrollTo(0, 0)
  }

  if (placed) {
    return (
      <section className="co-done">
        <span className="co-done-icon"><CheckIcon size={34} /></span>
        <p className="eyebrow-dark">ORDER PLACED</p>
        <h1>Thank you for your order!</h1>
        <p className="co-done-no">Order number <strong>{placed.number}</strong></p>
        <p className="muted">
          Total {formatPrice(placed.total)}. Our team will call you on +91 {placed.phone} shortly to confirm
          your order and payment. Please note down your order number: you can use it any time to track your order.
        </p>
        <div className="co-done-steps">
          <h2>Your delivery progress</h2>
          <OrderSteps status="new" createdAt={placed.at} />
          <p className="muted">We will update these steps as your order moves. Open <strong>Track your order</strong> any time to see where it is.</p>
        </div>
        <div className="co-done-actions">
          <Link to={`/track-order?order=${placed.number}`} className="btn-dark">Track your order</Link>
          <Link to="/shop" className="btn-outline">Continue shopping</Link>
        </div>
      </section>
    )
  }

  if (!items.length) {
    return (
      <section className="co-empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Add a few products to your cart, then come back here to check out.</p>
        <Link to="/shop" className="btn-dark">Continue shopping</Link>
      </section>
    )
  }

  const field = (name, label, props = {}, hint) => (
    <label className={'co-field' + (errors[name] ? ' has-error' : '')}>
      <span>{label}</span>
      <input name={name} value={f[name]} onChange={(e) => set(name, e.target.value)} {...props} />
      {errors[name] ? <em>{errors[name]}</em> : hint ? <small>{hint}</small> : null}
    </label>
  )

  return (
    <div className="co">
      <nav className="breadcrumb">
        <Link to="/">Home</Link> / <button type="button" className="link-btn" onClick={() => setOpen(true)}>Cart</button> / <span>Checkout</span>
      </nav>
      <h1 className="co-title">Checkout</h1>

      <form className="co-grid" onSubmit={submit} ref={formRef} noValidate>
        <div className="co-main">
          {/* 1. Contact */}
          <section className="co-card">
            <h2><span>1</span> Contact details</h2>
            {field('name', 'Full name', { autoComplete: 'name', placeholder: 'e.g. Rahul Sharma' })}
            <div className="co-row">
              <label className={'co-field' + (errors.phone ? ' has-error' : '')}>
                <span>Mobile number</span>
                <div className="co-phone">
                  <b>+91</b>
                  <input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number"
                    value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                </div>
                {errors.phone ? <em>{errors.phone}</em> : <small>We may call or WhatsApp you about your cart or order</small>}
              </label>
              {field('email', 'Email (optional)', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' }, 'For your order receipt')}
            </div>
          </section>

          {/* 2. Address */}
          <section className="co-card">
            <h2><span>2</span> Delivery address</h2>
            <div className="co-row">
              <label className={'co-field' + (errors.pincode ? ' has-error' : '')}>
                <span>Pincode</span>
                <input name="pincode" inputMode="numeric" autoComplete="postal-code" placeholder="6-digit pincode"
                  value={f.pincode} onChange={(e) => onPincode(e.target.value)} />
                {errors.pincode ? <em>{errors.pincode}</em>
                  : pinState === 'loading' ? <small>Finding your city…</small>
                  : pinState === 'found' ? <small className="ok">City and state filled in</small>
                  : pinState === 'notfound' ? <small>Pincode not found. Please check it, or fill in city and state yourself.</small>
                  : <small>City and state fill in automatically</small>}
              </label>
              {field('city', 'City / District', { autoComplete: 'address-level2' })}
            </div>
            <label className={'co-field' + (errors.state ? ' has-error' : '')}>
              <span>State</span>
              <select name="state" value={f.state} onChange={(e) => set('state', e.target.value)} autoComplete="address-level1">
                <option value="">Select state</option>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {errors.state && <em>{errors.state}</em>}
            </label>
            {field('address1', 'House / flat no., building', { autoComplete: 'address-line1', placeholder: 'e.g. Flat 302, Green Park Society' })}
            {field('address2', 'Street, area, locality', { autoComplete: 'address-line2', placeholder: 'e.g. MG Road, Koregaon Park' })}
            {field('landmark', 'Landmark (optional)', { placeholder: 'e.g. Near City Mall' })}

            <label className="co-check">
              <input type="checkbox" checked={f.wantsGst} onChange={(e) => set('wantsGst', e.target.checked)} />
              I need a GST invoice (for business purchases)
            </label>
            {f.wantsGst && (
              <div className="co-row">
                <label className={'co-field' + (errors.gstin ? ' has-error' : '')}>
                  <span>GSTIN</span>
                  <input name="gstin" value={f.gstin} maxLength={15} placeholder="e.g. 27ABCDE1234F1Z5"
                    onChange={(e) => set('gstin', e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ''))} />
                  {errors.gstin && <em>{errors.gstin}</em>}
                </label>
                {field('business', 'Business name (optional)')}
              </div>
            )}

            <label className="co-field">
              <span>Order note (optional)</span>
              <textarea name="note" rows={3} value={f.note} onChange={(e) => set('note', e.target.value)}
                placeholder="e.g. Please deliver after 5 pm" />
            </label>
          </section>

          {/* 3. Payment (online payment will be added later) */}
          <section className="co-card">
            <h2><span>3</span> Payment</h2>
            <p className="co-pay-soon">After you place the order, our team will call you to confirm it. You can pay by cash, UPI, debit/credit card or bank transfer.</p>
          </section>
        </div>

        {/* Summary */}
        <aside className="co-side">
          <section className="co-card co-summary">
            <div className="co-summary-head">
              <h2>Order summary</h2>
              <button type="button" className="link-btn" onClick={() => setOpen(true)}>Edit cart</button>
            </div>
            <ul className="co-items">
              {items.map((i) => (
                <li key={i.key}>
                  <span className="co-thumb">
                    <img src={i.image} alt="" />
                    <b>{i.qty}</b>
                  </span>
                  <div>
                    <p>{i.name}</p>
                    {i.variant && <small>{i.variant}</small>}
                    {stockIssues[i.key] && (
                      <p className="stock-warn">
                        {stockIssues[i.key]}.{' '}
                        <button type="button" className="link-btn" onClick={() => updateQty(i.key, 0)}>Remove</button>
                      </p>
                    )}
                  </div>
                  <strong>{formatPrice(i.price * i.qty)}</strong>
                </li>
              ))}
            </ul>
            <dl className="co-totals">
              <div><dt>Subtotal ({count} item{count === 1 ? '' : 's'})</dt><dd>{formatPrice(subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>{shipping ? formatPrice(shipping) : <span className="free">FREE</span>}</dd></div>
              <p className="co-ship-tip">{DELIVERY_NOTE}</p>
              <div className="co-grand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
            </dl>
            <p className="muted small">Inclusive of all taxes</p>

            {orderError && <p className="co-error" role="alert">{orderError}</p>}
            <button className="btn-dark full co-place" disabled={placing || hasStockIssue}>
              {placing ? 'Placing your order…' : <>Place order · {formatPrice(total)}</>}
            </button>

            <div className="co-trust">
              <span><ShieldIcon size={18} /> Safe &amp; secure checkout</span>
              <span><TruckIcon size={18} /> Free delivery in Mumbai</span>
            </div>
          </section>
        </aside>
      </form>
    </div>
  )
}
