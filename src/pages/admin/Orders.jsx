import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { formatPrice } from '../../data/products'
import { ChatIcon, CloseIcon, SearchIcon, TrashIcon } from '../../components/Icons'
import { downloadOrdersReport, filterOrders, rangeFor, ymd } from './report'
import { openLabels } from './labels'
import { CANCELLED, ORDER_STATUSES, nextStep, statusInfo, statusLabel } from '../../data/orderStatus'

const ON_THE_WAY = ['shipped', 'in_transit', 'out_for_delivery']

// Date filter for the orders list.
const DATE_FILTERS = [
  ['all', 'All time'],
  ['today', 'Today'],
  ['last7', 'Last 7 days'],
  ['last30', 'Last 30 days'],
  ['last90', 'Last 90 days'],
  ['custom', 'Choose dates'],
]

// Errors when supabase/order-status.sql has not been run yet get a clear hint.
function updateError(error) {
  const m = error?.message || 'no permission'
  if (/orders_status_check|check constraint/i.test(m) || /status_notes/i.test(m)) {
    return 'Could not update order: the new delivery steps are not switched on yet. Run supabase/order-status.sql in Supabase → SQL Editor.'
  }
  return 'Could not update order: ' + m
}

const fmtDate = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

// Orders section of the admin dashboard.
export default function Orders({ setToast, onCountNew }) {
  const [orders, setOrders] = useState(null) // null = loading
  const [loadError, setLoadError] = useState('')
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [dateKind, setDateKind] = useState('all')
  const [dateFrom, setDateFrom] = useState(() => ymd(new Date(Date.now() - 6 * 864e5)))
  const [dateTo, setDateTo] = useState(() => ymd(new Date()))
  const [openId, setOpenId] = useState(null)
  const [showReport, setShowReport] = useState(false)
  const [selected, setSelected] = useState(() => new Set()) // order ids ticked for labels

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
    if (error) {
      setLoadError(
        error.code === '42P01' || /does not exist|schema cache/i.test(error.message)
          ? 'The orders table has not been created yet. Run supabase/orders.sql in Supabase → SQL Editor.'
          : error.message,
      )
      setOrders([])
      return
    }
    setLoadError('')
    setOrders(data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
  }, [load])

  useEffect(() => {
    if (orders) onCountNew?.(orders.filter((o) => o.status === 'new').length)
  }, [orders, onCountNew])

  const dateRange = rangeFor(dateKind, dateFrom, dateTo)
  const badDates = dateKind === 'custom' && (!dateRange || dateRange.from >= dateRange.to)

  // The summary and status boxes count the orders in the chosen dates (not the search or status filter).
  const inRange = badDates ? [] : filterOrders(orders || [], dateRange, '')
  const todayStr = new Date().toDateString()
  const stats = {
    all: inRange.length,
    today: (orders || []).filter((o) => new Date(o.created_at).toDateString() === todayStr).length,
    value: inRange.filter((o) => o.status !== 'cancelled').reduce((n, o) => n + Number(o.total), 0),
    byStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s.value, inRange.filter((o) => o.status === s.value).length])),
  }
  const dateLabel = DATE_FILTERS.find(([k]) => k === dateKind)?.[1]

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (badDates) return []
    return filterOrders(orders || [], dateRange, status)
      .filter((o) => !q || [o.order_number, o.customer?.name, o.customer?.phone, o.customer?.city].join(' ').toLowerCase().includes(q))
    // dateRange is rebuilt every render; its inputs are the real dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, status, query, dateKind, dateFrom, dateTo, badDates])

  const listValue = list.filter((o) => o.status !== 'cancelled').reduce((n, o) => n + Number(o.total), 0)
  const filtered = Boolean(query.trim() || status || dateKind !== 'all')
  function clearFilters() {
    setQuery('')
    setStatus('')
    setDateKind('all')
  }

  async function update(order, changes, message) {
    const { data, error } = await supabase.from('orders').update(changes).eq('id', order.id).select('*')
    if (error || !data?.length) return setToast(updateError(error))
    setOrders((prev) => prev.map((o) => (o.id === order.id ? data[0] : o)))
    if (message) setToast(message)
  }

  async function remove(order) {
    if (!window.confirm(`Delete order ${order.order_number}?\n\nThis cannot be undone. To keep a record, set its status to "Cancelled" instead.`)) return
    const { data, error } = await supabase.from('orders').delete().eq('id', order.id).select('id')
    if (error || !data?.length) return setToast('Could not delete order: ' + (error?.message || 'no permission'))
    setOrders((prev) => prev.filter((o) => o.id !== order.id))
    setOpenId(null)
    setToast(`Order ${order.order_number} deleted.`)
  }

  const open = orders?.find((o) => o.id === openId)

  // ----- shipping labels -----
  const chosen = (orders || []).filter((o) => selected.has(o.id))
  const allVisibleChosen = list.length > 0 && list.every((o) => selected.has(o.id))

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allVisibleChosen) list.forEach((o) => next.delete(o.id))
      else list.forEach((o) => next.add(o.id))
      return next
    })
  }

  function printLabels(picked) {
    if (!picked.length) return
    const cancelled = picked.filter((o) => o.status === 'cancelled').length
    if (cancelled && !window.confirm(`${cancelled} of these orders ${cancelled === 1 ? 'is' : 'are'} cancelled. Print ${cancelled === 1 ? 'its label' : 'their labels'} anyway?`)) return
    if (!openLabels(picked)) setToast('Your browser blocked the labels tab. Allow pop-ups for this site and try again.')
  }

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Orders</h1>
          <p className="adm-muted">Orders placed by customers on the website.</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn adm-btn-ghost" onClick={() => { setOrders(null); load() }}>Refresh</button>
          <button className="adm-btn adm-btn-dark" onClick={() => setShowReport(true)} disabled={!orders}>Download report</button>
        </div>
      </div>

      {loadError && <p className="adm-error">{loadError}</p>}

      <div className="adm-stats adm-stats-2">
        <div className="adm-card adm-stat"><span>Orders today</span><strong>{stats.today}</strong></div>
        <div className="adm-card adm-stat"><span>Total value</span><strong>{formatPrice(stats.value)}</strong><small className="adm-muted">{dateLabel} · cancelled not counted</small></div>
      </div>

      {/* "All orders", then one box per status in delivery order. Click a status to show only those orders. */}
      <div className="adm-st-grid" role="group" aria-label="Orders by status">
        <button type="button" aria-pressed={!status} className={'adm-st is-all' + (!status ? ' active' : '')} onClick={() => setStatus('')}>
          <span>All orders</span>
          <strong>{stats.all}</strong>
        </button>
        {ORDER_STATUSES.map((s) => {
          const n = stats.byStatus[s.value]
          const todo = n > 0 && ['new', 'confirmed', 'packed'].includes(s.value)
          return (
            <button key={s.value} type="button" aria-pressed={status === s.value}
              className={'adm-st is-' + s.value + (status === s.value ? ' active' : '') + (todo ? ' todo' : '')}
              onClick={() => setStatus(status === s.value ? '' : s.value)}
              title={todo ? 'Needs action' : undefined}>
              <span>{s.admin}</span>
              <strong>{n}</strong>
            </button>
          )
        })}
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <SearchIcon size={16} />
            <input placeholder="Search by order no., name, phone or city" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.admin}</option>)}
          </select>
        </div>

        <div className="adm-datebar">
          <div className="adm-range" role="group" aria-label="Order date">
            {DATE_FILTERS.map(([k, l]) => (
              <button key={k} type="button" className={dateKind === k ? 'active' : ''} aria-pressed={dateKind === k} onClick={() => setDateKind(k)}>{l}</button>
            ))}
          </div>
          {dateKind === 'custom' && (
            <div className="adm-datebar-pick">
              <label className="adm-field"><span>From</span><input type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} /></label>
              <label className="adm-field"><span>To</span><input type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} /></label>
            </div>
          )}
          {orders && (
            <p className="adm-datebar-sum">
              {badDates ? 'Please choose a valid From and To date.' : (
                <>
                  <strong>{list.length}</strong> order{list.length === 1 ? '' : 's'} · <strong>{formatPrice(listValue)}</strong>
                  <span className="adm-muted"> (cancelled not counted)</span>
                  {filtered && <> · <button type="button" className="adm-link" onClick={clearFilters}>Clear filters</button></>}
                </>
              )}
            </p>
          )}
        </div>

        {chosen.length > 0 ? (
          <div className="adm-bulk" role="region" aria-label="Selected orders">
            <span><strong>{chosen.length}</strong> selected</span>
            <button className="adm-link" onClick={() => setSelected(new Set())}>Clear selection</button>
            <button className="adm-btn adm-btn-light" onClick={() => printLabels(chosen)}>
              🏷️ Print / download {chosen.length} label{chosen.length === 1 ? '' : 's'}
            </button>
          </div>
        ) : (
          list.length > 0 && <p className="adm-hint adm-import-tip">Tick orders to print or download their shipping labels.</p>
        )}

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="adm-col-check">
                  <input type="checkbox" checked={allVisibleChosen} onChange={toggleAllVisible} disabled={!list.length}
                    aria-label="Select all orders shown" title="Select all orders shown" />
                </th>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} className={'adm-click' + (selected.has(o.id) ? ' adm-row-selected' : '')} onClick={() => setOpenId(o.id)}>
                  <td className="adm-col-check" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} aria-label={`Select order ${o.order_number}`} />
                  </td>
                  <td>
                    <strong>{o.order_number}</strong>
                    <span className="adm-muted adm-block">{fmtDate(o.created_at)}</span>
                  </td>
                  <td>
                    {o.customer?.name}
                    <span className="adm-muted adm-block">+91 {o.customer?.phone} · {o.customer?.city}</span>
                  </td>
                  <td>{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                  <td><strong>{formatPrice(o.total)}</strong></td>
                  <td><span className={'adm-status-pill is-' + o.status}>{statusLabel(o.status)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders === null && <p className="adm-empty">Loading orders…</p>}
          {orders && list.length === 0 && !loadError && (
            <p className="adm-empty">{orders.length ? 'No orders match these filters.' : 'No orders yet. They will appear here when customers check out.'}</p>
          )}
        </div>
      </div>

      {showReport && orders && (
        <ReportDialog orders={orders} onClose={() => setShowReport(false)}
          onDone={(name) => { setShowReport(false); setToast(`Report downloaded: ${name}`) }} />
      )}
      {open && <OrderDetail order={open} onClose={() => setOpenId(null)} onUpdate={update} onDelete={remove} onLabel={() => printLabels([open])} />}
    </>
  )
}

function OrderDetail({ order: o, onClose, onUpdate, onDelete, onLabel }) {
  const c = o.customer || {}
  const [note, setNote] = useState(o.admin_note || '')
  const [ship, setShip] = useState({ courier: o.courier || '', tracking_number: o.tracking_number || '', tracking_url: o.tracking_url || '' })
  const shipChanged = ship.courier !== (o.courier || '') || ship.tracking_number !== (o.tracking_number || '') || ship.tracking_url !== (o.tracking_url || '')
  const trackLink = `${window.location.origin}/track-order?order=${o.order_number}`

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const address = [c.address1, c.address2, c.landmark && `Landmark: ${c.landmark}`, `${c.city}, ${c.state} – ${c.pincode}`].filter(Boolean)
  const waText = encodeURIComponent(`Hi ${c.name}, thank you for your order ${o.order_number} (${formatPrice(o.total)}) at Lazy Bikers India.

Track your order any time: ${trackLink}`)

  return (
    <div className="adm-drawer-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="adm-drawer" role="dialog" aria-label={`Order ${o.order_number}`}>
        <div className="adm-drawer-head">
          <div>
            <h2>{o.order_number}</h2>
            <p className="adm-muted">{fmtDate(o.created_at)}</p>
          </div>
          <button className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>

        <div className="adm-drawer-body">
          <button type="button" className="adm-btn adm-btn-dark adm-label-btn" onClick={onLabel}>🏷️ Print / download shipping label</button>

          <StatusBox key={o.status} order={o} onUpdate={onUpdate} trackLink={trackLink} />
          <label className="adm-field">
            <span>Payment</span>
            <select value={o.payment_status} onChange={(e) => onUpdate(o, { payment_status: e.target.value }, 'Payment status updated.')}>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>

          <h3>Courier &amp; tracking <small className="adm-muted">customer sees this on the Track Order page</small></h3>
          <div className="adm-ship">
            <label className="adm-field">
              <span>Courier</span>
              <input list="adm-couriers" value={ship.courier} onChange={(e) => setShip({ ...ship, courier: e.target.value })} placeholder="e.g. Delhivery" />
              <datalist id="adm-couriers">
                {['Delhivery', 'DTDC', 'Blue Dart', 'India Post', 'Ekart', 'Xpressbees', 'Shadowfax', 'Shiprocket'].map((c) => <option key={c} value={c} />)}
              </datalist>
            </label>
            <label className="adm-field">
              <span>Tracking number</span>
              <input value={ship.tracking_number} onChange={(e) => setShip({ ...ship, tracking_number: e.target.value })} />
            </label>
            <label className="adm-field adm-ship-url">
              <span>Tracking link <small>optional — from the courier's website</small></span>
              <input type="url" value={ship.tracking_url} onChange={(e) => setShip({ ...ship, tracking_url: e.target.value })} placeholder="https://…" />
            </label>
            <div className="adm-ship-actions">
              <button className="adm-btn adm-btn-dark" disabled={!shipChanged}
                onClick={() => onUpdate(o, { courier: ship.courier.trim() || null, tracking_number: ship.tracking_number.trim() || null, tracking_url: ship.tracking_url.trim() || null }, 'Courier details saved.')}>
                Save courier details
              </button>
              <a className="adm-link" href={trackLink} target="_blank" rel="noreferrer">See what the customer sees ↗</a>
            </div>
          </div>

          <h3>Customer</h3>
          <div className="adm-info">
            <p><strong>{c.name}</strong></p>
            <p><a href={`tel:+91${c.phone}`}>+91 {c.phone}</a>{c.email && <> · <a href={`mailto:${c.email}`}>{c.email}</a></>}</p>
            <div className="adm-contact-btns">
              <a className="adm-btn adm-btn-ghost" href={`tel:+91${c.phone}`}>Call</a>
              <a className="adm-btn adm-btn-ghost" href={`https://wa.me/91${c.phone}?text=${waText}`} target="_blank" rel="noreferrer"><ChatIcon size={16} /> WhatsApp</a>
            </div>
          </div>

          <h3>Delivery address</h3>
          <div className="adm-info">
            {address.map((line) => <p key={line}>{line}</p>)}
            {c.gstin && <p className="adm-gst">GSTIN: <strong>{c.gstin}</strong>{c.business && ` · ${c.business}`}</p>}
          </div>

          {c.note && (
            <>
              <h3>Customer note</h3>
              <div className="adm-info adm-note">{c.note}</div>
            </>
          )}

          <h3>Items</h3>
          <ul className="adm-order-items">
            {o.items.map((i, n) => (
              <li key={n}>
                {i.image ? <img src={i.image} alt="" /> : <span className="adm-noimg" />}
                <div>
                  <a href={`/product/${i.slug}`} target="_blank" rel="noreferrer">{i.name}</a>
                  <span className="adm-muted">{i.variant ? `${i.variant} · ` : ''}{formatPrice(i.price)} × {i.qty}</span>
                </div>
                <strong>{formatPrice(i.price * i.qty)}</strong>
              </li>
            ))}
          </ul>
          <dl className="adm-order-totals">
            <div><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{Number(o.shipping) ? formatPrice(o.shipping) : 'FREE'}</dd></div>
            <div className="adm-order-grand"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>

          <label className="adm-field">
            <span>Private note <small>only you can see this</small></span>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Customer asked for delivery after 5 pm" />
          </label>
          <div className="adm-drawer-actions">
            <button className="adm-btn adm-btn-dark" disabled={note === (o.admin_note || '')} onClick={() => onUpdate(o, { admin_note: note }, 'Note saved.')}>Save note</button>
            <button className="adm-btn adm-btn-ghost adm-danger-btn" onClick={() => onDelete(o)}><TrashIcon size={15} /> Delete order</button>
          </div>
        </div>
      </aside>
    </div>
  )
}

// Status, "next step" button, a short update for the customer, and a ready-made WhatsApp message.
// Keyed by status in the parent, so the note box resets when the status changes.
function StatusBox({ order: o, onUpdate, trackLink }) {
  const saved = o.status_notes?.[o.status] || ''
  const [stepNote, setStepNote] = useState(saved)
  const next = nextStep(o.status)
  const info = statusInfo(o.status) || CANCELLED
  const c = o.customer || {}

  const move = (value) => onUpdate(o, { status: value }, `Order marked as ${statusLabel(value)}. Send the customer an update on WhatsApp if you like.`)

  function saveNote() {
    const notes = { ...(o.status_notes || {}) }
    const text = stepNote.trim()
    if (text) notes[o.status] = text
    else delete notes[o.status]
    onUpdate(o, { status_notes: notes }, text ? 'Update saved. The customer sees it on the Track Order page.' : 'Update removed.')
  }

  // Uses the text in the box, so a typed update can be sent straight away.
  const lines = [
    `Hi ${(c.name || '').split(' ')[0] || 'there'}, an update on your Lazy Bikers India order ${o.order_number}:`,
    '',
    `*${info.label}*: ${info.message}`,
    stepNote.trim() ? `Update: ${stepNote.trim()}` : null,
    ON_THE_WAY.includes(o.status) && (o.courier || o.tracking_number)
      ? [o.courier && `Courier: ${o.courier}`, o.tracking_number && `Tracking no.: ${o.tracking_number}`].filter(Boolean).join(' · ')
      : null,
    '',
    `Track your order: ${trackLink}`,
  ].filter((l) => l !== null) // '' entries are intended blank lines
  const waHref = `https://wa.me/91${c.phone}?text=${encodeURIComponent(lines.join('\n'))}`

  return (
    <div className="adm-status-box">
      <div className="adm-status-row">
        <label className="adm-field">
          <span>Order status</span>
          <select value={o.status} onChange={(e) => move(e.target.value)}>
            {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.admin}</option>)}
          </select>
        </label>
        {next && <button type="button" className="adm-btn adm-btn-dark" onClick={() => move(next.value)}>Mark as {next.admin} →</button>}
      </div>
      <label className="adm-field">
        <span>Update for the customer <small>optional · shown on the Track Order page under “{info.label}”</small></span>
        <input value={stepNote} maxLength={160} onChange={(e) => setStepNote(e.target.value)}
          placeholder={o.status === 'out_for_delivery' ? 'e.g. Delivery between 4 and 7 pm' : 'e.g. Reached the Pune hub'} />
      </label>
      <div className="adm-status-actions">
        <button type="button" className="adm-btn adm-btn-ghost" disabled={stepNote.trim() === saved} onClick={saveNote}>Save update</button>
        {c.phone && (
          <a className="adm-btn adm-btn-ghost" href={waHref} target="_blank" rel="noreferrer"><ChatIcon size={16} /> Send update on WhatsApp</a>
        )}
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
  ['all', 'All orders'],
]

function ReportDialog({ orders, onClose, onDone }) {
  const [kind, setKind] = useState('month')
  const [from, setFrom] = useState(() => ymd(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [to, setTo] = useState(() => ymd(new Date()))
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const range = rangeFor(kind, from, to)
  const badDates = kind === 'custom' && (!range || range.from >= range.to)
  const picked = badDates ? [] : filterOrders(orders, range, status)

  async function download() {
    setBusy(true)
    setError('')
    try {
      const label = RANGES.find(([k]) => k === kind)[1]
      onDone(await downloadOrdersReport(picked, { range, label, status }))
    } catch (e) {
      setError('Could not create the report: ' + e.message)
      setBusy(false)
    }
  }

  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-card adm-modal adm-report" role="dialog" aria-label="Download orders report">
        <div className="adm-modal-head">
          <h2>Download orders report</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>

        <div className="adm-field">
          <span>Which orders?</span>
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
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.admin}</option>)}
          </select>
        </label>

        <p className="adm-hint">
          {badDates ? 'Please choose a valid From and To date.'
            : <><strong>{picked.length}</strong> order{picked.length === 1 ? '' : 's'} will be in the report. The Excel file has 3 sheets: Summary, Orders and Items.</>}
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
