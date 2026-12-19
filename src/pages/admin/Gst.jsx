import { useCallback, useEffect, useMemo, useState } from 'react'
import writeXlsxFile from 'write-excel-file/browser'
import { supabase } from '../../lib/supabase'
import { useProducts } from '../../context/ProductsContext'
import { CATEGORIES, isBrandNew } from '../../data/products'
import { DEFAULT_SETTINGS, SCHEMES, categoryName, gstReport, lineTax, monthLabel, round2, taxFor, thisMonth } from './gstMath'

const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const half = (n) => n / 2
const dateIN = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const missingTable = (e) => e && (e.code === '42P01' || e.code === 'PGRST205' || /gst_settings|product_costs/.test(e.message || ''))

// Admin → GST (owner only): GST on the month's delivered orders, per product and per HSN.
export default function Gst({ setToast }) {
  const { products } = useProducts()
  const [month, setMonth] = useState(thisMonth())
  const [orders, setOrders] = useState(null)
  const [settings, setSettings] = useState(null)
  const [costs, setCosts] = useState([])
  const [error, setError] = useState('')
  const [setup, setSetup] = useState(false)
  const [editing, setEditing] = useState(null) // product id being edited
  const [showSettings, setShowSettings] = useState(false)

  const load = useCallback(async () => {
    setError('')
    const [o, s, c] = await Promise.all([
      supabase.from('orders').select('order_number, created_at, status, status_at, customer, items').eq('status', 'delivered'),
      supabase.from('gst_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('product_costs').select('*'),
    ])
    if (o.error) return setError('Could not load orders: ' + o.error.message)
    setOrders(o.data || [])
    if (missingTable(s.error) || missingTable(c.error)) { setSetup(true); setSettings(DEFAULT_SETTINGS); return }
    if (s.error || c.error) return setError('Could not load GST settings: ' + (s.error || c.error).message)
    setSetup(false)
    setSettings({ ...DEFAULT_SETTINGS, ...(s.data || {}), categories: { ...DEFAULT_SETTINGS.categories, ...(s.data?.categories || {}) } })
    setCosts(c.data || [])
  }, [])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads once on open
  useEffect(() => { load() }, [load])

  const report = useMemo(
    () => (orders && settings ? gstReport({ orders, products, costs, settings, month }) : null),
    [orders, products, costs, settings, month],
  )

  async function saveCost(id, values) {
    const row = { product_id: id, ...values, updated_at: new Date().toISOString() }
    const { error } = await supabase.from('product_costs').upsert(row)
    if (error) return setToast('Could not save: ' + error.message)
    setCosts((list) => [...list.filter((c) => String(c.product_id) !== String(id)), row])
    setEditing(null)
    setToast('Saved')
  }

  async function saveSettings(next) {
    const { error } = await supabase.from('gst_settings').upsert({ id: 1, ...next, updated_at: new Date().toISOString() })
    if (error) return setToast('Could not save: ' + error.message)
    setSettings(next)
    setShowSettings(false)
    setToast('GST settings saved')
  }

  const composition = settings?.scheme === 'composition'
  const none = settings?.scheme === 'none'
  const t = report?.totals

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>GST</h1>
          <p className="adm-muted">GST on orders delivered in the month. Prices on the website include GST.</p>
        </div>
        <div className="adm-head-actions gst-actions">
          <label className="gst-month">
            <span>Month</span>
            <input type="month" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </label>
          <button className="adm-btn adm-btn-ghost" onClick={() => setShowSettings((v) => !v)} disabled={!settings || setup}>GST settings</button>
          <button className="adm-btn adm-btn-dark" onClick={() => downloadGst(report, settings, month)} disabled={!report}>Download Excel</button>
        </div>
      </div>

      {error && <p className="adm-error">{error}</p>}
      {setup && (
        <p className="adm-card gst-note">
          The GST page is not switched on yet: run <code>supabase/gst.sql</code> in Supabase → SQL Editor. Until then the
          figures below use suggested rates, and purchase prices can’t be saved.
        </p>
      )}
      {settings && !setup && !settings.confirmed && !none && (
        <p className="adm-card gst-note">
          <strong>Rates not checked yet.</strong> The HSN codes and GST rates are suggestions. Ask your CA to confirm them, then
          open <button type="button" className="adm-link" onClick={() => setShowSettings(true)}>GST settings</button>, correct anything and tick “Checked by my CA”.
        </p>
      )}
      {none && <p className="adm-card gst-note">GST settings say you are <strong>not registered</strong> for GST, so no GST is worked out.</p>}

      {showSettings && settings && <SettingsForm settings={settings} onSave={saveSettings} onCancel={() => setShowSettings(false)} />}

      {!report ? (
        !error && <p className="adm-muted">Loading…</p>
      ) : (
        <>
          <div className="adm-stats gst-stats">
            <div className="adm-card adm-stat"><span>Sales · {monthLabel(month)}</span><strong>{inr(t.value)}</strong><small className="adm-muted">{t.orders} delivered order{t.orders === 1 ? '' : 's'} · {t.qty} item{t.qty === 1 ? '' : 's'}</small></div>
            {composition ? (
              <div className="adm-card adm-stat"><span>Tax to pay ({settings.composition_rate}% of sales)</span><strong>{inr(t.tax)}</strong><small className="adm-muted">Composition scheme</small></div>
            ) : (
              <>
                <div className="adm-card adm-stat"><span>Taxable value</span><strong>{inr(t.taxable)}</strong><small className="adm-muted">Sales without GST</small></div>
                <div className="adm-card adm-stat"><span>CGST</span><strong>{inr(half(t.tax))}</strong><small className="adm-muted">Central, half of GST</small></div>
                <div className="adm-card adm-stat"><span>SGST</span><strong>{inr(half(t.tax))}</strong><small className="adm-muted">Maharashtra, half of GST</small></div>
              </>
            )}
          </div>
          {!composition && !none && <p className="gst-total">Total GST to pay for {monthLabel(month)}: <strong>{inr(t.tax)}</strong></p>}

          {report.noCost.length > 0 && (
            <p className="adm-card gst-note gst-warn">
              <strong>{report.noCost.length} pre-owned product{report.noCost.length === 1 ? ' has' : 's have'} no purchase price.</strong> GST
              for {report.noCost.length === 1 ? 'it' : 'them'} is worked out on the full selling price (the higher figure). Click <b>Edit</b> on the row
              and enter what you paid, so GST is charged only on your profit.
            </p>
          )}
          {report.noRate.length > 0 && (
            <p className="adm-card gst-note gst-warn"><strong>No GST rate for:</strong> {report.noRate.map((r) => r.name).join(', ')}. Set a rate with <b>Edit</b> or in GST settings.</p>
          )}

          <ProductGst products={products} costs={costs} settings={settings} />

          <section className="adm-card adm-table-card gst-section">
            <h2 className="gst-h2">GST per product <small className="adm-muted">(sold in {monthLabel(month)})</small></h2>
            {report.products.length === 0 ? (
              <p className="adm-muted gst-empty">No orders were delivered in {monthLabel(month)}. Orders count here once you mark them “Delivered”.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table gst-table">
                  <thead>
                    <tr>
                      <th>Product</th><th>HSN</th><th>Rate</th><th className="num">Qty</th><th className="num">Sales</th>
                      {!composition && settings.margin_scheme && <th className="num">Bought for</th>}
                      <th className="num">Taxable</th>
                      {!composition && <><th className="num">CGST</th><th className="num">SGST</th></>}
                      <th className="num">{composition ? 'Tax' : 'Total GST'}</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.products.map((r) => editing === r.id ? (
                      <EditRow key={r.id} row={r} cost={costs.find((c) => String(c.product_id) === String(r.id))} settings={settings}
                        cols={composition ? 7 : settings.margin_scheme ? 11 : 10}
                        onSave={(v) => saveCost(r.id, v)} onCancel={() => setEditing(null)} />
                    ) : (
                      <tr key={r.id}>
                        <td>
                          <div className="adm-prod">
                            {r.image ? <img src={r.image} alt="" /> : <span className="adm-noimg" />}
                            <div>
                              <strong>{r.name}</strong>
                              <span className="adm-muted">{r.missing ? 'Product deleted' : `${categoryName(r.category)} · ${r.used ? 'Pre-owned' : 'Brand new'}`}</span>
                            </div>
                          </div>
                        </td>
                        <td>{r.hsn || <span className="adm-muted">—</span>}</td>
                        <td>{r.rate == null ? <span className="gst-bad">Not set</span> : `${r.rate}%`}{r.ownRate && <small className="adm-muted"> (own)</small>}</td>
                        <td className="num">{r.qty}</td>
                        <td className="num">{inr(r.value)}</td>
                        {!composition && settings.margin_scheme && (
                          <td className="num">
                            {!r.used ? <span className="adm-muted">—</span> : r.purchase == null ? <span className="gst-bad">Not entered</span> : (
                              <>{inr(r.purchase * r.qty)}<small className="gst-sub">Profit {inr(r.margin)}</small></>
                            )}
                          </td>
                        )}
                        <td className="num">{inr(r.taxable)}</td>
                        {!composition && <><td className="num">{inr(half(r.tax))}</td><td className="num">{inr(half(r.tax))}</td></>}
                        <td className="num"><strong>{inr(r.tax)}</strong></td>
                        <td>{!r.missing && !setup && <button type="button" className="adm-link" onClick={() => setEditing(r.id)}>Edit</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>Total</td><td></td><td></td><td className="num">{t.qty}</td><td className="num">{inr(t.value)}</td>
                      {!composition && settings.margin_scheme && <td></td>}
                      <td className="num">{inr(t.taxable)}</td>
                      {!composition && <><td className="num">{inr(half(t.tax))}</td><td className="num">{inr(half(t.tax))}</td></>}
                      <td className="num">{inr(t.tax)}</td><td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          {report.hsn.length > 0 && !composition && !none && (
            <section className="adm-card adm-table-card gst-section">
              <h2 className="gst-h2">HSN summary <small className="adm-muted">(for GSTR-1)</small></h2>
              <div className="adm-table-wrap">
                <table className="adm-table gst-table">
                  <thead><tr><th>HSN</th><th>Rate</th><th className="num">Qty</th><th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">Total GST</th></tr></thead>
                  <tbody>
                    {report.hsn.map((h) => (
                      <tr key={`${h.hsn}|${h.rate}`}>
                        <td>{h.hsn || <span className="gst-bad">No HSN</span>}</td><td>{h.rate == null ? '—' : `${h.rate}%`}</td><td className="num">{h.qty}</td>
                        <td className="num">{inr(h.taxable)}</td><td className="num">{inr(half(h.tax))}</td><td className="num">{inr(half(h.tax))}</td><td className="num"><strong>{inr(h.tax)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {report.orders.length > 0 && (
            <details className="adm-card gst-section gst-orders">
              <summary>Orders counted ({report.orders.length})</summary>
              <div className="adm-table-wrap">
                <table className="adm-table gst-table">
                  <thead><tr><th>Order</th><th>Delivered</th><th>Customer</th><th className="num">Amount</th><th className="num">{composition ? 'Tax' : 'GST inside'}</th></tr></thead>
                  <tbody>
                    {report.orders.map((o) => (
                      <tr key={o.number}><td>{o.number}</td><td>{dateIN(o.at)}</td><td>{o.name}</td><td className="num">{inr(o.value)}</td><td className="num">{inr(o.tax)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <p className="adm-hint gst-foot">
            Worked out with today’s GST settings. This page helps you and your CA; the GST return itself is filed on the GST portal.
          </p>
        </>
      )}
    </>
  )
}

// "GST on one product": pick any product (sold or not) and see the GST inside its price.
function ProductGst({ products, costs, settings }) {
  const [query, setQuery] = useState('')
  const [id, setId] = useState(null)
  const [price, setPrice] = useState('')
  const [qty, setQty] = useState(1)
  const [purchase, setPurchase] = useState('')
  const product = products.find((p) => String(p.id) === String(id))
  const cost = costs.find((c) => String(c.product_id) === String(id))
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || product?.name === query) return []
    return products.filter((p) => `${p.name} ${p.brand || ''}`.toLowerCase().includes(q)).slice(0, 8)
  }, [query, products, product])

  function pick(p) {
    const c = costs.find((x) => String(x.product_id) === String(p.id))
    setId(p.id); setQuery(p.name); setPrice(String(p.price)); setQty(1); setPurchase(c?.purchase_price != null ? String(c.purchase_price) : '')
  }

  const used = product ? !isBrandNew(product) : false
  const { hsn, rate } = product ? taxFor(product, cost, settings) : {}
  const n = (v) => (String(v).trim() === '' || Number.isNaN(Number(v)) ? null : Number(v))
  const q = Math.max(1, Math.floor(n(qty) || 1))
  const value = (n(price) ?? 0) * q
  const t = product ? lineTax({ value, qty: q, rate, used, purchase: n(purchase), settings }) : null
  const composition = settings.scheme === 'composition'
  const marginOn = settings.scheme === 'regular' && settings.margin_scheme && used

  return (
    <section className="adm-card gst-section gst-one">
      <h2 className="gst-h2">GST on one product</h2>
      <div className="gst-one-body">
        <div className="gst-one-form">
          <label className="adm-field gst-one-search">
            <span>Product</span>
            <input value={query} onChange={(e) => { setQuery(e.target.value); setId(null) }} placeholder="Type a product name…" autoComplete="off" />
            {matches.length > 0 && (
              <ul className="gst-one-list" role="listbox">
                {matches.map((p) => (
                  <li key={p.id}><button type="button" onClick={() => pick(p)}>
                    {p.images?.[0] ? <img src={p.images[0]} alt="" /> : <span className="adm-noimg" />}
                    <span><strong>{p.name}</strong><small>{isBrandNew(p) ? 'Brand new' : 'Pre-owned'} · {inr(p.price)}</small></span>
                  </button></li>
                ))}
              </ul>
            )}
          </label>
          {product && (
            <div className="gst-one-inputs">
              <label className="adm-field"><span>Selling price (₹, GST included)</span><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
              <label className="adm-field"><span>Quantity</span><input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
              {marginOn && <label className="adm-field"><span>Bought for (₹ per piece)</span><input inputMode="decimal" value={purchase} onChange={(e) => setPurchase(e.target.value)} placeholder="Not entered" /></label>}
            </div>
          )}
        </div>
        {!product ? (
          <p className="adm-muted gst-one-empty">Choose a product to see how much GST is inside its price.</p>
        ) : (
          <dl className="gst-one-result">
            <div><dt>Product</dt><dd>{product.name} <small className="adm-muted">· {categoryName(product.category)} · {used ? 'Pre-owned' : 'Brand new'}</small></dd></div>
            <div><dt>HSN · Rate</dt><dd>{hsn || '—'} · {composition ? `${settings.composition_rate}% of sales (composition)` : rate == null ? 'Not set' : `${rate}%`}</dd></div>
            <div><dt>Selling price{q > 1 ? ` × ${q}` : ''}</dt><dd>{inr(value)}</dd></div>
            {marginOn && t.basis === 'margin' && <div><dt>Profit (price − bought for)</dt><dd>{inr(t.margin)}</dd></div>}
            {!composition && <div><dt>Taxable value</dt><dd>{inr(t.taxable)}</dd></div>}
            {!composition && <div><dt>CGST</dt><dd>{inr(t.tax / 2)}</dd></div>}
            {!composition && <div><dt>SGST</dt><dd>{inr(t.tax / 2)}</dd></div>}
            <div className="gst-one-total"><dt>{composition ? 'Tax to pay' : 'Total GST'}</dt><dd>{inr(t.tax)}</dd></div>
            {t.basis === 'nocost' && <p className="gst-one-note">No purchase price, so GST is on the full price. Enter “Bought for” to see GST on the profit only.</p>}
            {t.basis === 'margin' && <p className="gst-one-note">Margin scheme: GST only on your profit{t.margin === 0 ? ' — no profit, so no GST' : ''}.</p>}
            {t.basis === 'norate' && <p className="gst-one-note">No GST rate is set for this category. Set it in GST settings.</p>}
            {settings.scheme === 'none' && <p className="gst-one-note">Not registered for GST: no GST.</p>}
          </dl>
        )}
      </div>
    </section>
  )
}

// Inline editor for one product: purchase price (pre-owned) and its own HSN / rate.
function EditRow({ row, cost, settings, cols, onSave, onCancel }) {
  const cat = settings.categories?.[row.category] || {}
  const [purchase, setPurchase] = useState(cost?.purchase_price ?? '')
  const [hsn, setHsn] = useState(cost?.hsn ?? '')
  const [rate, setRate] = useState(cost?.gst_rate ?? '')
  const [busy, setBusy] = useState(false)
  const n = (v) => (String(v).trim() === '' ? null : Number(v))
  const bad = [purchase, rate].some((v) => String(v).trim() !== '' && (Number.isNaN(Number(v)) || Number(v) < 0)) || (n(rate) ?? 0) > 40

  async function save(e) {
    e.preventDefault()
    if (bad) return
    setBusy(true)
    await onSave({ purchase_price: n(purchase), hsn: hsn.trim() || null, gst_rate: n(rate) })
    setBusy(false)
  }
  return (
    <tr className="gst-edit">
      <td colSpan={cols}>
        <form onSubmit={save}>
          <strong>{row.name}</strong>
          {row.used && (
            <label className="adm-field">
              <span>Bought for (₹ per piece)</span>
              <input inputMode="decimal" value={purchase} onChange={(e) => setPurchase(e.target.value)} placeholder="e.g. 18000" autoFocus />
            </label>
          )}
          <label className="adm-field">
            <span>HSN code</span>
            <input value={hsn} onChange={(e) => setHsn(e.target.value)} placeholder={cat.hsn ? `${cat.hsn} (category)` : 'Category’s'} maxLength={8} />
          </label>
          <label className="adm-field">
            <span>GST rate %</span>
            <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={cat.rate != null ? `${cat.rate} (category)` : 'Category’s'} />
          </label>
          <div className="gst-edit-actions">
            <button className="adm-btn adm-btn-dark" disabled={busy || bad}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
          </div>
          <p className="adm-hint">Leave HSN and rate empty to use the category’s. The purchase price is private: customers never see it.{bad && <span className="gst-bad"> Please enter valid numbers (rate up to 40%).</span>}</p>
        </form>
      </td>
    </tr>
  )
}

function SettingsForm({ settings, onSave, onCancel }) {
  const [f, setF] = useState(settings)
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const setCat = (slug, k, v) => setF((p) => ({ ...p, categories: { ...p.categories, [slug]: { ...p.categories[slug], [k]: v } } }))
  const gstinOk = !f.gstin || /^[0-9]{2}[A-Z0-9]{13}$/.test(f.gstin.trim().toUpperCase())

  async function save(e) {
    e.preventDefault()
    if (!gstinOk) return
    setBusy(true)
    const categories = Object.fromEntries(Object.entries(f.categories).map(([k, c]) => [k, { hsn: (c.hsn || '').trim(), rate: c.rate === '' || c.rate == null ? null : Number(c.rate) }]))
    await onSave({ ...f, gstin: f.gstin.trim().toUpperCase(), composition_rate: Number(f.composition_rate) || 0, categories })
    setBusy(false)
  }
  return (
    <form className="adm-card gst-settings" onSubmit={save}>
      <h2>GST settings</h2>
      <div className="gst-settings-grid">
        <label className="adm-field">
          <span>GSTIN</span>
          <input value={f.gstin || ''} onChange={(e) => set('gstin', e.target.value)} placeholder="27ABCDE1234F1Z5" maxLength={15} />
          {!gstinOk && <small className="gst-bad">A GSTIN has 15 letters/numbers and starts with 2 numbers (27 for Maharashtra).</small>}
        </label>
        <label className="adm-field">
          <span>Scheme</span>
          <select value={f.scheme} onChange={(e) => set('scheme', e.target.value)}>
            {SCHEMES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        {f.scheme === 'composition' && (
          <label className="adm-field">
            <span>Composition rate % (of sales)</span>
            <input inputMode="decimal" value={f.composition_rate} onChange={(e) => set('composition_rate', e.target.value)} />
          </label>
        )}
      </div>
      {f.scheme === 'regular' && (
        <>
          <label className="gst-check">
            <input type="checkbox" checked={f.margin_scheme} onChange={(e) => set('margin_scheme', e.target.checked)} />
            <span><strong>Margin scheme for pre-owned</strong>: GST only on profit (selling price − purchase price).</span>
          </label>
          <table className="adm-table gst-cat-table">
            <thead><tr><th>Category</th><th>HSN code</th><th>GST rate %</th></tr></thead>
            <tbody>
              {CATEGORIES.map((c) => (
                <tr key={c.slug}>
                  <td>{c.name}</td>
                  <td><input value={f.categories[c.slug]?.hsn ?? ''} onChange={(e) => setCat(c.slug, 'hsn', e.target.value)} maxLength={8} /></td>
                  <td><input inputMode="decimal" value={f.categories[c.slug]?.rate ?? ''} onChange={(e) => setCat(c.slug, 'rate', e.target.value)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="adm-hint">One product can have its own HSN or rate: use <b>Edit</b> on its row.</p>
        </>
      )}
      <label className="gst-check">
        <input type="checkbox" checked={f.confirmed} onChange={(e) => set('confirmed', e.target.checked)} />
        <span><strong>Checked by my CA</strong>: hides the “Rates not checked yet” message.</span>
      </label>
      <div className="gst-edit-actions">
        <button className="adm-btn adm-btn-dark" disabled={busy || !gstinOk}>{busy ? 'Saving…' : 'Save settings'}</button>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

async function downloadGst(report, settings, month) {
  const head = (v) => ({ value: v, fontWeight: 'bold', backgroundColor: '#14171C', textColor: '#FFFFFF' })
  const m = (n) => ({ value: round2(n), type: Number, format: '#,##0.00' })
  const composition = settings.scheme === 'composition'
  const t = report.totals
  const summary = [
    [head('GST report'), head(monthLabel(month))],
    ['GSTIN', settings.gstin || 'Not entered'],
    ['Scheme', SCHEMES.find((s) => s.value === settings.scheme)?.label || settings.scheme],
    ['Delivered orders', t.orders],
    ['Items', t.qty],
    ['Sales (GST included)', m(t.value)],
    ...(composition
      ? [[`Tax to pay (${settings.composition_rate}% of sales)`, m(t.tax)]]
      : [['Taxable value', m(t.taxable)], ['CGST', m(t.tax / 2)], ['SGST', m(t.tax / 2)], ['Total GST', m(t.tax)]]),
    ['Rates checked by CA', settings.confirmed ? 'Yes' : 'No — suggested rates'],
    ['Note', 'Prices include GST. Pre-owned: GST on profit (margin scheme) when a purchase price is entered.'],
  ]
  const pCols = ['Product', 'Condition', 'HSN', 'Rate %', 'Qty', 'Sales', 'Bought for', 'Profit', 'Taxable', 'CGST', 'SGST', 'Total GST']
  const pRows = report.products.map((r) => [
    r.name, r.used ? 'Pre-owned' : 'Brand new', r.hsn, r.rate ?? '', r.qty, m(r.value),
    r.used && r.purchase != null ? m(r.purchase * r.qty) : '', r.used && r.purchase != null ? m(r.margin) : '',
    m(r.taxable), m(r.tax / 2), m(r.tax / 2), m(r.tax),
  ])
  const hCols = ['HSN', 'Rate %', 'Qty', 'Taxable', 'CGST', 'SGST', 'Total GST']
  const hRows = report.hsn.map((h) => [h.hsn, h.rate ?? '', h.qty, m(h.taxable), m(h.tax / 2), m(h.tax / 2), m(h.tax)])
  const oCols = ['Order', 'Delivered', 'Customer', 'Amount', 'GST inside']
  const oRows = report.orders.map((o) => [o.number, dateIN(o.at), o.name, m(o.value), m(o.tax)])
  const sheet = (name, cols, rows, widths) => ({
    sheet: name, data: [cols.map(head), ...(rows.length ? rows : [[`No delivered orders in ${monthLabel(month)}`]])],
    columns: widths.map((width) => ({ width })), stickyRowsCount: 1,
  })
  await writeXlsxFile([
    { sheet: 'Summary', data: summary, columns: [{ width: 34 }, { width: 44 }] },
    sheet('Products', pCols, pRows, [36, 12, 10, 8, 6, 14, 14, 14, 14, 12, 12, 13]),
    sheet('HSN summary', hCols, hRows, [10, 8, 6, 14, 12, 12, 13]),
    sheet('Orders', oCols, oRows, [18, 14, 24, 14, 13]),
  ]).toFile(`lazy-bikers-gst-${month}.xlsx`)
}
