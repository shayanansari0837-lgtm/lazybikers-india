import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { formatPrice } from '../../data/products'
import { ChatIcon, CloseIcon, TrashIcon } from '../../components/Icons'
import { downloadCartsReport, filterCarts, rangeFor, ymd } from './report'

function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
  const days = Math.round(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

const visitorLabel = (id) => 'Visitor #' + id.slice(0, 4).toUpperCase()

// Carts tab: what visitors have left in their carts without ordering.
export default function Carts({ setToast }) {
  const [carts, setCarts] = useState(null) // null = loading
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('') // '' | 'checkout' | 'browsing'
  const [showReport, setShowReport] = useState(false)

  const load = useCallback(async () => {
    const [{ data, error }, { data: orders }] = await Promise.all([
      supabase.from('carts').select('*').order('updated_at', { ascending: false }),
      supabase.from('orders').select('customer, created_at').order('created_at', { ascending: false }).limit(500),
    ])
    if (error) {
      setLoadError(
        /does not exist|schema cache/i.test(error.message)
          ? 'The carts table has not been created yet. Run supabase/carts.sql in Supabase → SQL Editor.'
          : error.message,
      )
      setCarts([])
      return
    }
    // Hide carts whose customer has since placed an order with the same phone number.
    const ordered = new Map()
    for (const o of orders || []) {
      const p = o.customer?.phone
      if (p && !ordered.has(p)) ordered.set(p, new Date(o.created_at).getTime())
    }
    setLoadError('')
    setCarts(data.filter((c) => {
      const t = c.contact?.phone && ordered.get(c.contact.phone)
      return !t || t < new Date(c.updated_at).getTime() - 60 * 60 * 1000
    }))
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
  }, [load])

  const stats = useMemo(() => {
    const list = carts || []
    return {
      active: list.length,
      checkout: list.filter((c) => c.status === 'checkout').length,
      value: list.reduce((n, c) => n + Number(c.value), 0),
    }
  }, [carts])

  // Products sitting in the most carts.
  const wanted = useMemo(() => {
    const byId = new Map()
    for (const c of carts || []) {
      for (const i of c.items) {
        const w = byId.get(i.id) || { ...i, carts: 0, units: 0 }
        w.carts += 1
        w.units += i.qty
        byId.set(i.id, w)
      }
    }
    return [...byId.values()].sort((a, b) => b.carts - a.carts || b.units - a.units).slice(0, 5)
  }, [carts])

  const list = useMemo(() => (carts || []).filter((c) => (filter ? c.status === filter : true)), [carts, filter])

  async function remove(c) {
    if (!window.confirm('Remove this cart from the list?')) return
    const { data, error } = await supabase.from('carts').delete().eq('visitor_id', c.visitor_id).select('visitor_id')
    if (error || !data?.length) return setToast('Could not remove cart: ' + (error?.message || 'no permission'))
    setCarts((prev) => prev.filter((x) => x.visitor_id !== c.visitor_id))
    setToast('Cart removed.')
  }

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Carts</h1>
          <p className="adm-muted">Products visitors added to their cart but haven't ordered yet. Carts older than 30 days are removed automatically.</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn adm-btn-ghost" onClick={() => { setCarts(null); load() }}>Refresh</button>
          <button className="adm-btn adm-btn-dark" onClick={() => setShowReport(true)} disabled={!carts}>Download report</button>
        </div>
      </div>

      {loadError && <p className="adm-error">{loadError}</p>}

      <div className="adm-stats">
        <div className="adm-card adm-stat"><span>Active carts</span><strong>{stats.active}</strong></div>
        <div className="adm-card adm-stat"><span>Checkout started, no order</span><strong>{stats.checkout}</strong></div>
        <div className="adm-card adm-stat"><span>Value in carts</span><strong>{formatPrice(stats.value)}</strong></div>
        <div className="adm-card adm-stat">
          <span>Most wanted</span>
          <strong className="adm-stat-text">{wanted[0] ? wanted[0].name : '—'}</strong>
        </div>
      </div>

      {showReport && carts && (
        <CartsReportDialog carts={carts} onClose={() => setShowReport(false)}
          onDone={(name) => { setShowReport(false); setToast('Report downloaded: ' + name) }} />
      )}

      <div className="adm-carts-grid">
        <div className="adm-card adm-table-card">
          <div className="adm-toolbar">
            <div className="adm-seg">
              {[['', 'All'], ['checkout', 'Checkout started'], ['browsing', 'Browsing']].map(([v, l]) => (
                <button key={v} className={filter === v ? 'active' : ''} onClick={() => setFilter(v)}>{l}</button>
              ))}
            </div>
          </div>

          <div className="adm-cart-list">
            {list.map((c) => (
              <CartRow key={c.visitor_id} cart={c} onRemove={() => remove(c)} />
            ))}
            {carts === null && <p className="adm-empty">Loading carts…</p>}
            {carts && list.length === 0 && !loadError && (
              <p className="adm-empty">{carts.length ? 'No carts in this filter.' : 'No saved carts yet. They appear here when visitors add products to their cart.'}</p>
            )}
          </div>
        </div>

        <aside className="adm-card adm-section adm-wanted">
          <h2>Most wanted products</h2>
          {wanted.length === 0 && <p className="adm-hint">Nothing yet.</p>}
          <ol>
            {wanted.map((w) => (
              <li key={w.id}>
                {w.image ? <img src={w.image} alt="" /> : <span className="adm-noimg" />}
                <div>
                  <a href={`/product/${w.slug}`} target="_blank" rel="noreferrer">{w.name}</a>
                  <span className="adm-muted">In {w.carts} cart{w.carts === 1 ? '' : 's'} · {w.units} unit{w.units === 1 ? '' : 's'}</span>
                </div>
              </li>
            ))}
          </ol>
          {wanted.length > 0 && <p className="adm-hint">Tip: products in many carts are good candidates for an offer.</p>}
        </aside>
      </div>
    </>
  )
}

function CartRow({ cart: c, onRemove }) {
  const contact = c.contact
  const first = c.items[0]?.name || 'your items'
  const wa = contact?.phone
    ? `https://wa.me/91${contact.phone}?text=${encodeURIComponent(
        `Hi ${contact.name || ''}, this is Lazy Bikers India. We noticed ${first}${c.items.length > 1 ? ' and more' : ''} in your cart. Can we help you complete your order?`,
      )}`
    : null

  return (
    <div className="adm-cart">
      <div className="adm-cart-head">
        <div>
          <strong>{contact?.name || visitorLabel(c.visitor_id)}</strong>
          <span className={'adm-status-pill ' + (c.status === 'checkout' ? 'is-new' : '')}>
            {c.status === 'checkout' ? 'Checkout started' : 'Browsing'}
          </span>
          <span className="adm-muted adm-block">
            Last active {timeAgo(c.updated_at)}
            {contact?.phone && <> · +91 {contact.phone}</>}
            {contact?.city && <> · {contact.city}</>}
          </span>
        </div>
        <div className="adm-cart-value">
          <strong>{formatPrice(c.value)}</strong>
          <span className="adm-muted">{c.item_count} item{c.item_count === 1 ? '' : 's'}</span>
        </div>
      </div>

      <ul className="adm-cart-items">
        {c.items.map((i, n) => (
          <li key={n}>
            {i.image ? <img src={i.image} alt="" /> : <span className="adm-noimg" />}
            <span>
              <a href={`/product/${i.slug}`} target="_blank" rel="noreferrer">{i.name}</a>
              <span className="adm-muted">{i.variant ? `${i.variant} · ` : ''}{formatPrice(i.price)} × {i.qty}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="adm-cart-actions">
        {contact?.phone ? (
          <>
            <a className="adm-btn adm-btn-ghost" href={`tel:+91${contact.phone}`}>Call</a>
            <a className="adm-btn adm-btn-ghost" href={wa} target="_blank" rel="noreferrer"><ChatIcon size={16} /> WhatsApp</a>
          </>
        ) : (
          <span className="adm-muted">No contact details — this visitor hasn't reached checkout.</span>
        )}
        <button className="adm-icon-btn adm-danger" title="Remove from list" onClick={onRemove}><TrashIcon size={16} /></button>
      </div>
    </div>
  )
}

const RANGES = [
  ['today', 'Today'],
  ['week', 'This week'],
  ['month', 'This month'],
  ['lastMonth', 'Last month'],
  ['custom', 'Choose dates'],
  ['all', 'All carts'],
]

function CartsReportDialog({ carts, onClose, onDone }) {
  const [kind, setKind] = useState('all')
  const [from, setFrom] = useState(() => ymd(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [to, setTo] = useState(() => ymd(new Date()))
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const range = rangeFor(kind, from, to)
  const badDates = kind === 'custom' && (!range || range.from >= range.to)
  const picked = badDates ? [] : filterCarts(carts, range, status)

  async function download() {
    setBusy(true)
    setError('')
    try {
      const label = RANGES.find(([k]) => k === kind)[1]
      onDone(await downloadCartsReport(picked, { range, label, status }))
    } catch (e) {
      setError('Could not create the report: ' + e.message)
      setBusy(false)
    }
  }

  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-card adm-modal adm-report" role="dialog" aria-label="Download carts report">
        <div className="adm-modal-head">
          <h2>Download carts report</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>

        <div className="adm-field">
          <span>Carts last active</span>
          <div className="adm-range">
            {RANGES.map(([k, l]) => (
              <button key={k} type="button" className={kind === k ? 'active' : ''} onClick={() => setKind(k)}>{l}</button>
            ))}
          </div>
        </div>

        {kind === 'custom' && (
          <div className="adm-row">
            <label className="adm-field"><span>From</span><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="adm-field"><span>To</span><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}

        <label className="adm-field">
          <span>Customers</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All carts</option>
            <option value="checkout">Checkout started (with phone number)</option>
            <option value="browsing">Browsing only (no contact details)</option>
          </select>
        </label>

        <p className="adm-hint">
          {badDates ? 'Please choose a valid From and To date.'
            : <><strong>{picked.length}</strong> cart{picked.length === 1 ? '' : 's'} will be in the report. The Excel file has 3 sheets: Summary, Carts and Items.</>}
        </p>
        {error && <p className="adm-error">{error}</p>}

        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="adm-btn adm-btn-dark" onClick={download} disabled={busy || badDates}>
            {busy ? 'Preparing…' : 'Download Excel'}
          </button>
        </div>
      </div>
    </div>
  )
}
