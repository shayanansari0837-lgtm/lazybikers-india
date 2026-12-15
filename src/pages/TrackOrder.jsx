import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../data/products'
import { TruckIcon } from '../components/Icons'
import OrderSteps from '../components/OrderSteps'
import { CANCELLED, ORDER_STEPS, stepIndex } from '../data/orderStatus'
import { findMyOrder, myOrders } from '../lib/myOrders'
import './TrackOrder.css'

const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function TrackOrder() {
  const [params] = useSearchParams()
  // An order placed on this device is opened straight away, without typing the phone number.
  const [saved] = useState(() => findMyOrder(params.get('order')))
  const [recent] = useState(myOrders)
  const [number, setNumber] = useState(params.get('order') || '')
  const [phone, setPhone] = useState(saved?.phone || '')
  const [busy, setBusy] = useState(Boolean(saved))
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)

  useEffect(() => {
    document.title = 'Track your order | Lazy Bikers India'
  }, [])

  async function lookup(num, ph) {
    if (!supabase) { setBusy(false); return setError('Order tracking is not available right now. Please contact us.') }
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('track_order', { p_number: num, p_phone: ph })
    setBusy(false)
    if (error) return setError('Something went wrong. Please try again in a moment.')
    if (!data) return setError('We could not find an order with this number and phone number. Please check both and try again.')
    setOrder(data)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opening a saved order once on arrival
    if (saved) lookup(saved.number, saved.phone)
  }, [saved])

  function submit(e) {
    e.preventDefault()
    const num = number.trim().toUpperCase()
    const ph = phone.replace(/\D/g, '').slice(-10)
    if (!/^LB-/.test(num)) return setError('Order numbers start with LB-, for example LB-261204-A1B2C.')
    if (ph.length !== 10) return setError('Please enter the 10-digit phone number you used for the order.')
    lookup(num, ph)
  }

  function openRecent(o) {
    setNumber(o.number)
    setPhone(o.phone)
    lookup(o.number, o.phone)
  }

  return (
    <div className="track">
      <nav className="breadcrumb"><Link to="/">Home</Link> / <span>Track your order</span></nav>

      {!order ? (
        <section className="track-form-wrap">
          <span className="track-icon"><TruckIcon size={30} /></span>
          <h1>Track your order</h1>
          <p className="muted">Enter your order number and the phone number you used when ordering.</p>
          <form className="track-form" onSubmit={submit}>
            <label>
              <span>Order number</span>
              <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="LB-261204-A1B2C" autoCapitalize="characters" required autoFocus={!number} />
            </label>
            <label>
              <span>Phone number</span>
              <div className="track-phone">
                <b>+91</b>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" maxLength={14} placeholder="10-digit mobile number" required autoFocus={!!number} />
              </div>
            </label>
            {error && <p className="track-error">{error}</p>}
            <button className="btn-dark" disabled={busy}>{busy ? 'Finding your order…' : 'Track order'}</button>
          </form>
          {recent.length > 0 && (
            <div className="track-recent">
              <h2>Your orders on this device</h2>
              <ul>
                {recent.map((o) => (
                  <li key={o.number}>
                    <button type="button" onClick={() => openRecent(o)} disabled={busy}>
                      <strong>{o.number}</strong>
                      {o.at && <span className="muted">Placed {fmtDay(o.at)}</span>}
                      <span className="track-recent-go">Track →</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="track-help">You can find your order number on the screen shown after ordering. Can't find it? <Link to="/contact">Contact us</Link>.</p>
        </section>
      ) : (
        <OrderStatus order={order} onBack={() => setOrder(null)} />
      )}
    </div>
  )
}

function OrderStatus({ order: o, onBack }) {
  const cancelled = o.status === 'cancelled'
  const reached = Math.max(0, stepIndex(o.status))
  const current = ORDER_STEPS[reached]
  const note = (s) => o.status_notes?.[s]

  return (
    <section className="track-result">
      <div className="track-head">
        <div>
          <p className="eyebrow-dark">Order {o.order_number}</p>
          <h1>{cancelled ? CANCELLED.label : current.label}</h1>
          <p className="muted">Placed on {fmtDay(o.created_at)}{o.name ? ` by ${o.name}` : ''}</p>
        </div>
        <button className="btn-outline" onClick={onBack}>Track another order</button>
      </div>

      {cancelled ? (
        <div className="track-cancelled">{CANCELLED.message} <Link to="/contact">Contact us</Link>{note('cancelled') && <p className="track-cancel-note">{note('cancelled')}</p>}</div>
      ) : (
        <>
          <div className="track-now">
            <p className="track-message">{current.message}</p>
            {note(current.value) && <p className="track-note"><strong>Update:</strong> {note(current.value)}</p>}
          </div>
          <OrderSteps status={o.status} createdAt={o.created_at} statusAt={o.status_at} notes={o.status_notes} />
        </>
      )}

      {(o.courier || o.tracking_number) && !cancelled && (
        <div className="track-courier">
          <TruckIcon size={22} />
          <div>
            {o.courier && <p>Courier: <strong>{o.courier}</strong></p>}
            {o.tracking_number && <p>Tracking number: <strong>{o.tracking_number}</strong></p>}
          </div>
          {o.tracking_url && (
            <a className="btn-dark" href={o.tracking_url} target="_blank" rel="noreferrer">Track on courier site</a>
          )}
        </div>
      )}

      <div className="track-grid">
        <div className="track-card">
          <h2>Items</h2>
          <ul className="track-items">
            {o.items.map((i, n) => (
              <li key={n}>
                {i.image ? <img src={i.image} alt="" /> : <span className="track-noimg" />}
                <div>
                  <Link to={`/product/${i.slug}`}>{i.name}</Link>
                  <span className="muted">{i.variant ? `${i.variant} · ` : ''}Qty {i.qty}</span>
                </div>
                <strong>{formatPrice(i.price * i.qty)}</strong>
              </li>
            ))}
          </ul>
          <dl className="track-totals">
            <div><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{Number(o.shipping) ? formatPrice(o.shipping) : 'FREE'}</dd></div>
            <div className="track-grand"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </div>
        <div className="track-card">
          <h2>Delivery</h2>
          <p>Delivering to <strong>{[o.city, o.state].filter(Boolean).join(', ')}</strong></p>
          <p>Payment: <strong>{o.payment_status === 'paid' ? 'Paid' : o.payment_status === 'refunded' ? 'Refunded' : 'Pending'}</strong></p>
          <p className="muted small">Need to change something or have a question? <Link to="/contact">Contact us</Link> with your order number.</p>
          <p className="muted small"><Link to="/policies/shipping">Delivery policy</Link> · <Link to="/policies/returns">Exchange, returns &amp; cancellation</Link></p>
        </div>
      </div>
    </section>
  )
}
