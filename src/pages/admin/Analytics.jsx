import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useProducts } from '../../context/ProductsContext'
import { CATEGORIES } from '../../data/products'
import { CloseIcon } from '../../components/Icons'

// Admin → Analytics (Owner only). Anonymous page-view analytics recorded by
// src/lib/analytics.js and summarised by the functions in supabase/analytics.sql.

const RANGES = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7', label: '7 days', days: 7 },
  { key: '30', label: '30 days', days: 30 },
  { key: '90', label: '90 days', days: 90 },
]
const PAGE_SIZE = 50

const SOURCE_LABEL = {
  direct: 'Direct / typed link', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo',
  instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', youtube: 'YouTube', twitter: 'X (Twitter)',
  linkedin: 'LinkedIn', justdial: 'Justdial',
}
const DEVICE_LABEL = { mobile: 'Mobile', desktop: 'Laptop / desktop', tablet: 'Tablet' }
const OS_LABEL = { android: 'Android', ios: 'iPhone / iPad', windows: 'Windows', mac: 'Mac', linux: 'Linux', chromeos: 'Chromebook', other: 'Other' }
const BROWSER_LABEL = { chrome: 'Chrome', safari: 'Safari', firefox: 'Firefox', edge: 'Edge', samsung: 'Samsung Internet', opera: 'Opera', other: 'Other' }
const SPECIAL_COLLECTIONS = { 'brand-new': 'Brand New', 'pre-owned': 'Pre-Owned', 'sports-cycles': 'Sports Cycles', 'best-sellers': 'Best Sellers', 'new-arrivals': 'New Arrivals', sale: 'Sale' }
const POLICY_LABEL = { shipping: 'Delivery Policy', returns: 'Exchange & Returns', privacy: 'Privacy Policy', terms: 'Terms & Conditions' }

const num = (n) => Number(n || 0).toLocaleString('en-IN')
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)
const sourceLabel = (s) => SOURCE_LABEL[s] || s
const shortId = (id) => '#' + String(id).slice(-4).toUpperCase()

function rangeDates(days) {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
  return { from: from.toISOString(), to: new Date(now.getTime() + 60_000).toISOString() }
}

function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
const time = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const dayLabel = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function friendlyError(error) {
  const m = error?.message || ''
  if (error?.code === 'PGRST202' || /could not find the function|does not exist|schema cache/i.test(m)) {
    return 'Analytics is not switched on yet: run supabase/analytics.sql in Supabase → SQL Editor.'
  }
  if (/only the owner/i.test(m)) return 'Only the Owner can see analytics.'
  return 'Could not load analytics: ' + m
}

const isMissing = (e) => e?.code === 'PGRST202' || /could not find the function|does not exist|schema cache/i.test(e?.message || '')
const fullDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const FUNNEL_STEPS = [
  { key: 'visitors', label: 'Visited the website' },
  { key: 'viewed_product', label: 'Opened a product' },
  { key: 'added_to_cart', label: 'Added to cart', p2: true },
  { key: 'opened_checkout', label: 'Opened checkout' },
  { key: 'filled_details', label: 'Typed phone number at checkout', p2: true },
  { key: 'ordered', label: 'Placed an order' },
]

export default function Analytics() {
  const { products } = useProducts()
  const [rangeKey, setRangeKey] = useState('7')
  const [summary, setSummary] = useState(null)
  const [visitors, setVisitors] = useState(null) // { total, rows }
  const [insights, setInsights] = useState(null) // part 2: funnel, products, searches, contact
  const [insightsError, setInsightsError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [openVisitor, setOpenVisitor] = useState(null)

  const range = RANGES.find((r) => r.key === rangeKey)
  const productName = useMemo(() => Object.fromEntries(products.map((p) => [p.slug, p.name])), [products])

  const pageLabel = useCallback((path, type) => {
    const [, a, b] = path.split('/')
    if (type === 'home' || path === '/') return 'Home'
    if (type === 'product') return productName[decodeURIComponent(b || '')] || decodeURIComponent(b || path)
    if (type === 'collection') return CATEGORIES.find((c) => c.slug === b)?.name || SPECIAL_COLLECTIONS[b] || b
    if (type === 'shop') return 'Shop All'
    if (type === 'checkout') return 'Checkout'
    if (type === 'track') return 'Track Order'
    if (type === 'about') return 'About Us'
    if (type === 'contact') return 'Contact Us'
    if (type === 'policy') return POLICY_LABEL[b] || 'Policy'
    return a ? path : 'Home'
  }, [productName])

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    setError('')
    const { from, to } = rangeDates(range.days)
    const [s, v, ins] = await Promise.all([
      supabase.rpc('analytics_summary', { p_from: from, p_to: to }),
      supabase.rpc('analytics_visitors', { p_from: from, p_to: to, p_limit: PAGE_SIZE, p_offset: 0 }),
      supabase.rpc('analytics_insights', { p_from: from, p_to: to }),
    ])
    setLoading(false)
    // Part 2 is optional: without supabase/analytics-2.sql the rest of the page still works.
    setInsights(ins.error ? null : ins.data)
    setInsightsError(!ins.error ? '' : isMissing(ins.error)
      ? 'To see the sales funnel, products, searches and WhatsApp/Call taps, run supabase/analytics-2.sql in Supabase → SQL Editor.'
      : friendlyError(ins.error))
    if (s.error || v.error) {
      setError(friendlyError(s.error || v.error))
      setSummary(null)
      setVisitors(null)
      return
    }
    setSummary(s.data)
    setVisitors(v.data)
  }, [range.days])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch when the range changes
    load()
  }, [load])

  async function loadMore() {
    const { from, to } = rangeDates(range.days)
    setLoadingMore(true)
    const { data, error: e } = await supabase.rpc('analytics_visitors', { p_from: from, p_to: to, p_limit: PAGE_SIZE, p_offset: visitors.rows.length })
    setLoadingMore(false)
    if (e) return setError(friendlyError(e))
    setVisitors((prev) => ({ total: data.total, rows: [...prev.rows, ...data.rows] }))
  }

  const s = summary
  const pagesPerVisit = s?.visits ? (s.views / s.visits).toFixed(1) : '0'
  const condTotal = (s?.condition.brand_new || 0) + (s?.condition.pre_owned || 0)

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Analytics</h1>
          <p className="adm-muted">Anonymous website visits. Your own visits while logged in are not counted.</p>
        </div>
        <div className="adm-head-actions">
          <div className="an-range" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button key={r.key} type="button" className={r.key === rangeKey ? 'active' : ''} aria-pressed={r.key === rangeKey} onClick={() => setRangeKey(r.key)}>
                {r.label}
              </button>
            ))}
          </div>
          <button className="adm-btn adm-btn-ghost" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
        </div>
      </div>

      {error && <p className="adm-error">{error}</p>}
      {!s && loading && <p className="adm-empty">Loading analytics…</p>}

      {s && (
        <>
          <div className="adm-stats an-stats">
            <Tile label="Visitors" value={num(s.visitors)} />
            <Tile label="Page views" value={num(s.views)} />
            <Tile label="Pages per visit" value={pagesPerVisit} />
            <Tile label="Orders from tracked visitors" value={num(s.orders)} />
            <Tile label={<><span className="an-live-dot" aria-hidden="true" /> Live now</>} value={num(s.live)} hint="last 5 minutes" />
          </div>

          {s.daily.length > 1 && (
            <section className="adm-card an-card">
              <h2>Visitors per day</h2>
              <DailyChart days={s.daily} />
            </section>
          )}

          {insightsError && <p className="adm-card an-card an-setup">{insightsError}</p>}
          {insights && <Insights data={insights} from={rangeDates(range.days).from} pageLabel={pageLabel} />}

          <div className="an-grid">
            <section className="adm-card an-card">
              <h2>Most visited pages</h2>
              <ShareList
                rows={s.top_pages.map((p) => ({ key: p.path, label: pageLabel(p.path, p.page_type), sub: p.path, value: p.views, extra: `${num(p.visitors)} visitors` }))}
                unit="views" empty="No page views yet." />
            </section>

            <section className="adm-card an-card">
              <h2>Most viewed products</h2>
              <ShareList
                rows={s.top_products.map((p) => ({
                  key: p.slug, label: p.name, value: p.views, extra: `${num(p.visitors)} visitors`,
                  chip: p.brand_new ? 'Brand New' : 'Pre-Owned', chipNew: p.brand_new,
                }))}
                unit="views" empty="No product views yet." />
            </section>

            <section className="adm-card an-card">
              <h2>Brand New vs Pre-Owned</h2>
              <p className="adm-muted an-note">Views of the two sections and of their products.</p>
              <ShareList
                rows={[
                  { key: 'used', label: 'Pre-Owned', value: s.condition.pre_owned },
                  { key: 'new', label: 'Brand New', value: s.condition.brand_new },
                ]}
                total={condTotal} unit="views" empty="No views yet." />
            </section>

            <section className="adm-card an-card">
              <h2>Where visitors came from</h2>
              <ShareList rows={s.sources.map((r) => ({ key: r.source, label: sourceLabel(r.source), value: r.visits, extra: `${num(r.visitors)} visitors` }))}
                unit="visits" empty="No visits yet." />
            </section>

            <section className="adm-card an-card">
              <h2>Devices</h2>
              <ShareList rows={s.devices.map((r) => ({ key: r.name, label: DEVICE_LABEL[r.name] || r.name, value: r.visitors }))}
                unit="visitors" empty="No visits yet." />
              <h3 className="an-sub">Phone / computer type</h3>
              <ShareList rows={s.os.map((r) => ({ key: r.name, label: OS_LABEL[r.name] || r.name, value: r.visitors }))}
                unit="visitors" empty="" />
            </section>

            <section className="adm-card an-card">
              <h2>Browsers</h2>
              <ShareList rows={s.browsers.map((r) => ({ key: r.name, label: BROWSER_LABEL[r.name] || r.name, value: r.visitors }))}
                unit="visitors" empty="No visits yet." />
            </section>
          </div>

          <section className="adm-card adm-table-card an-visitors">
            <div className="an-visitors-head">
              <h2>Visitors <span className="adm-muted">({num(visitors?.total)})</span></h2>
              <p className="adm-muted">Latest first. A name shows only if the visitor ordered or typed it at checkout. Click a visitor to see the pages they opened.</p>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Pages</th>
                    <th>Visits</th>
                    <th>Came from</th>
                    <th>Device</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors?.rows.map((v) => (
                    <tr key={v.visitor_id} className="adm-click" onClick={() => setOpenVisitor(v)}>
                      <td>
                        <strong>{v.name || `Visitor ${shortId(v.visitor_id)}`}</strong>
                        <span className="an-tags">
                          {v.orders?.map((o) => <em key={o} className="an-tag-order">✓ {o}</em>)}
                          {v.has_cart && <em>🛒 Cart</em>}
                        </span>
                      </td>
                      <td>{num(v.views)}</td>
                      <td>{num(v.visits)}</td>
                      <td>{sourceLabel(v.source)}</td>
                      <td>{DEVICE_LABEL[v.device] || v.device}<span className="adm-muted adm-block">{OS_LABEL[v.os] || v.os}</span></td>
                      <td>{ago(v.last_seen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visitors && visitors.rows.length === 0 && <p className="adm-empty">No visitors in this period yet.</p>}
            </div>
            {visitors && visitors.rows.length < visitors.total && (
              <div className="an-more">
                <button className="adm-btn adm-btn-ghost" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading…' : `Show more (${num(visitors.total - visitors.rows.length)} left)`}
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {openVisitor && <Journey visitor={openVisitor} pageLabel={pageLabel} onClose={() => setOpenVisitor(null)} />}
    </>
  )
}

function Tile({ label, value, hint }) {
  return (
    <div className="adm-card adm-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small className="adm-muted">{hint}</small>}
    </div>
  )
}

// A ranked list with a thin share bar per row. Text stays in text colours; the bar shows the share.
function ShareList({ rows, total, unit, empty }) {
  const sum = total ?? rows.reduce((n, r) => n + Number(r.value || 0), 0)
  if (!rows.length || !sum) return empty ? <p className="adm-muted an-empty">{empty}</p> : null
  const max = Math.max(...rows.map((r) => Number(r.value || 0)))
  return (
    <ol className="an-list">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="an-row">
            <span className="an-label" title={r.sub || r.label}>
              {r.label}
              {r.chip && <em className={'an-chip' + (r.chipNew ? ' is-new' : '')}>{r.chip}</em>}
            </span>
            <span className="an-val">
              <strong>{num(r.value)}</strong> {unit} · {pct(r.value, sum)}%
              {r.extra && <span className="adm-muted"> · {r.extra}</span>}
            </span>
          </div>
          <div className="an-bar" aria-hidden="true"><span style={{ width: `${max ? (Number(r.value) / max) * 100 : 0}%` }} /></div>
        </li>
      ))}
    </ol>
  )
}

// Visitors per day as bars, with a hover tooltip that also shows page views.
function DailyChart({ days }) {
  const [hover, setHover] = useState(null)
  const W = 900
  const H = 220
  const pad = { top: 12, right: 8, bottom: 26, left: 36 }
  const max = Math.max(1, ...days.map((d) => d.visitors))
  const step = Math.pow(10, Math.floor(Math.log10(max)))
  const top = Math.ceil(max / step) * step
  const ticks = [0, top / 2, top]
  const plotW = W - pad.left - pad.right
  const plotH = H - pad.top - pad.bottom
  const slot = plotW / days.length
  const barW = Math.max(2, Math.min(28, slot - 2))
  const y = (v) => pad.top + plotH - (v / top) * plotH
  const labelEvery = Math.ceil(days.length / 8)

  return (
    <div className="an-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Visitors per day, highest ${max}`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="an-grid-line" />
            <text x={pad.left - 6} y={y(t) + 4} className="an-axis" textAnchor="end">{num(t)}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = pad.left + i * slot + (slot - barW) / 2
          const base = pad.top + plotH
          const h = d.visitors ? Math.max(2, base - y(d.visitors)) : 0
          const r = Math.min(4, barW / 2, h) // rounded top corners, flat on the baseline
          return (
            <g key={d.day}>
              {h > 0 && (
                <path className={'an-bar-mark' + (hover === i ? ' is-hover' : '')}
                  d={`M${x},${base} V${base - h + r} Q${x},${base - h} ${x + r},${base - h} H${x + barW - r} Q${x + barW},${base - h} ${x + barW},${base - h + r} V${base} Z`} />
              )}
              {i % labelEvery === 0 && <text x={pad.left + i * slot + slot / 2} y={H - 8} className="an-axis" textAnchor="middle">{dayLabel(d.day)}</text>}
              {/* bigger invisible hit area for hover */}
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          )
        })}
      </svg>
      {hover != null && (
        <div className="an-tip" style={{ left: `${((pad.left + hover * slot + slot / 2) / W) * 100}%` }}>
          <strong>{dayLabel(days[hover].day)}</strong>
          <span>{num(days[hover].visitors)} visitors</span>
          <span>{num(days[hover].views)} page views</span>
        </div>
      )}
    </div>
  )
}

// One visitor's pages, grouped by visit (session), oldest first.
function Journey({ visitor, pageLabel, onClose }) {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    supabase.rpc('analytics_journey', { p_visitor: visitor.visitor_id }).then(({ data, error: e }) => {
      if (!alive) return
      if (e) setError(friendlyError(e))
      else setEvents(data)
    })
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { alive = false; document.removeEventListener('keydown', onKey) }
  }, [visitor.visitor_id, onClose])

  const sessions = useMemo(() => {
    const out = []
    for (const e of events || []) {
      let s = out[out.length - 1]
      if (!s || s.id !== e.session_id) out.push((s = { id: e.session_id, first: e, items: [] }))
      s.items.push(e)
    }
    return out.reverse() // latest visit first
  }, [events])

  const title = visitor.name || `Visitor ${shortId(visitor.visitor_id)}`

  return (
    <div className="adm-drawer-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="adm-drawer" role="dialog" aria-label={`Pages opened by ${title}`}>
        <div className="adm-drawer-head">
          <div>
            <h2>{title}</h2>
            <p className="adm-muted">{num(visitor.views)} pages · {num(visitor.visits)} visit{visitor.visits === 1 ? '' : 's'} · first seen {ago(visitor.first_seen)}</p>
          </div>
          <button className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>
        <div className="adm-drawer-body">
          {error && <p className="adm-error">{error}</p>}
          {!events && !error && <p className="adm-muted">Loading…</p>}
          {sessions.map((s) => (
            <div key={s.id} className="an-session">
              <h3>
                {new Date(s.first.at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                <small className="adm-muted"> · from {sourceLabel(s.first.source)} · {DEVICE_LABEL[s.first.device] || s.first.device}, {OS_LABEL[s.first.os] || s.first.os}</small>
              </h3>
              <ol className="an-timeline">
                {s.items.map((e, i) => (
                  <li key={i} className={e.kind === 'view' ? '' : 'is-' + e.kind}>
                    <time>{time(e.at)}</time>
                    <JourneyItem e={e} pageLabel={pageLabel} />
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {events && events.length === 0 && <p className="adm-muted">No pages recorded for this visitor.</p>}
        </div>
      </aside>
    </div>
  )
}

function JourneyItem({ e, pageLabel }) {
  const page = e.page_type === 'product' ? (e.product || pageLabel(e.path, e.page_type)) : pageLabel(e.path, e.page_type)
  switch (e.kind) {
    case 'order':
      return <span>✅ Placed order <strong>{e.order_number}</strong></span>
    case 'add_to_cart':
      return <span>🛒 Added to cart: <strong>{e.product}</strong>{e.qty > 1 && <> × {e.qty}</>}{e.variant && <small className="adm-muted"> · {e.variant}</small>}</span>
    case 'checkout_details':
      return <span>📝 Typed phone number at checkout</span>
    case 'search':
      return <span>🔍 Searched <strong>“{e.search_term}”</strong><small className="adm-muted"> · {e.results == null ? '' : e.results === 0 ? 'nothing found' : `${num(e.results)} found`}</small></span>
    case 'contact':
      return <span>{e.contact === 'call' ? '📞 Tapped Call' : '💬 Tapped WhatsApp'}<small className="adm-muted"> on {page}</small></span>
    default:
      return <span>{page}<small className="adm-muted"> {e.path}</small></span>
  }
}

// Part 2: funnel, products, searches and WhatsApp/Call (supabase/analytics-2.sql).
function Insights({ data, from, pageLabel }) {
  const f = data.funnel
  const top = f.visitors || 0
  // Tracking of the new steps began later than part 1: say so when the chosen range starts earlier.
  const partial = !data.since || new Date(data.since) > new Date(from)
  const c = data.contact

  return (
    <>
      <section className="adm-card an-card">
        <h2>Sales funnel</h2>
        <p className="adm-muted an-note">How many visitors reached each step. The drop between two steps shows where people leave.</p>
        <ol className="an-funnel">
          {FUNNEL_STEPS.map((st, i) => {
            const n = f[st.key] || 0
            const prev = i ? f[FUNNEL_STEPS[i - 1].key] || 0 : 0
            return (
              <li key={st.key}>
                <span className="an-f-label">{i + 1}. {st.label}</span>
                <div className="an-f-bar" aria-hidden="true"><span style={{ width: `${top ? Math.max(n ? 1.5 : 0, (n / top) * 100) : 0}%` }} /></div>
                <span className="an-f-val">
                  <strong>{num(n)}</strong> <span className="adm-muted">· {pct(n, top)}%</span>
                  {i > 0 && prev > 0 && <small className="adm-muted adm-block">{pct(n, prev)}% of step {i}</small>}
                </span>
              </li>
            )
          })}
        </ol>
        {partial && (
          <p className="adm-muted an-since">
            ⓘ Steps 3 and 5, searches and WhatsApp/Call taps are recorded {data.since ? <>since {fullDate(data.since)}</> : 'from now on'}. Earlier visits don't have them, so those numbers may look low for this range.
          </p>
        )}
      </section>

      <section className="adm-card adm-table-card an-products">
        <div className="an-visitors-head">
          <h2>Products: viewed, added to cart, sold</h2>
          <p className="adm-muted">“Sold” counts every order in this period (cancelled orders left out). Views and cart count people.</p>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Page views</th>
                <th>People viewed</th>
                <th>Added to cart</th>
                <th>Sold</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.slug}>
                  <td><strong>{p.name}</strong><em className={'an-chip' + (p.brand_new ? ' is-new' : '')}>{p.brand_new ? 'Brand New' : 'Pre-Owned'}</em></td>
                  <td>{num(p.views)}</td>
                  <td>{num(p.viewers)}</td>
                  <td>{num(p.carted)}{p.viewers > 0 && <span className="adm-muted"> · {pct(p.carted, p.viewers)}%</span>}</td>
                  <td>{num(p.sold)}{p.sold_orders > 0 && <span className="adm-muted adm-block">{num(p.sold_orders)} order{p.sold_orders === 1 ? '' : 's'}</span>}</td>
                  <td><ProductNote p={p} partial={partial} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.products.length === 0 && <p className="adm-empty">No product views or sales in this period yet.</p>}
        </div>
      </section>

      <div className="an-grid an-grid-p2">
        <section className="adm-card an-card">
          <h2>What people search for</h2>
          <ShareList
            rows={data.searches.map((r) => ({ key: r.term, label: `“${r.term}”`, value: r.searches, extra: r.results === 0 ? 'nothing found' : r.results == null ? '' : `${num(r.results)} found` }))}
            unit="searches" empty="No searches yet." />
          <h3 className="an-sub">Searches that found nothing</h3>
          <p className="adm-muted an-note an-note-tight">Ideas for stock to add, or words to add to product names.</p>
          <ShareList
            rows={data.no_results.map((r) => ({ key: r.term, label: `“${r.term}”`, value: r.searches, extra: `${num(r.visitors)} people` }))}
            unit="searches" empty="None. Every search found something." />
        </section>

        <section className="adm-card an-card">
          <h2>WhatsApp and Call taps</h2>
          <div className="an-mini">
            <div><strong>{num(c.whatsapp)}</strong><span>💬 WhatsApp</span></div>
            <div><strong>{num(c.call)}</strong><span>📞 Call</span></div>
            <div><strong>{num(c.people)}</strong><span>people</span></div>
          </div>
          <h3 className="an-sub">Tapped on which page</h3>
          <ShareList
            rows={c.pages.map((r) => ({
              key: r.path, label: r.product || pageLabel(r.path, r.page_type), sub: r.path, value: r.taps,
              extra: [r.whatsapp && `${num(r.whatsapp)} WhatsApp`, r.call && `${num(r.call)} Call`].filter(Boolean).join(', '),
            }))}
            unit="taps" empty="No taps yet." />
        </section>
      </div>
    </>
  )
}

// A short hint per product. Icon + words, never colour alone.
function ProductNote({ p, partial }) {
  if (p.viewers >= 10 && p.carted === 0 && !partial) return <span className="an-note-flag">⚠ Many views, nobody added it. Check price or photos</span>
  if (p.carted > 0 && p.sold === 0) return <span className="an-note-flag">🛒 In carts, not bought yet</span>
  if (p.sold > 0 && p.views === 0) return <span className="adm-muted">Sold without a tracked view</span>
  if (p.sold > 0) return <span className="an-note-good">✓ Selling</span>
  return <span className="adm-muted">–</span>
}
