// GST maths for Admin → GST. Plain functions (no React) so they are easy to check.
//
// Prices on the website include GST ("Inclusive of all taxes"), so GST is taken out of
// the price:   taxable = price × 100 / (100 + rate),   GST = price − taxable.
// Pre-owned pieces under the margin scheme pay GST only on the profit
// (selling price − purchase price), worked out the same way; no profit = no GST.
// Delivery is Mumbai only (inside Maharashtra), so GST is split half CGST, half SGST.
// An order counts in the month it was delivered; cancelled orders never count.

import { CATEGORIES, isBrandNew } from '../../data/products'

export const SCHEMES = [
  { value: 'regular', label: 'Regular GST' },
  { value: 'composition', label: 'Composition scheme' },
  { value: 'none', label: 'Not registered for GST' },
]

export const DEFAULT_SETTINGS = {
  gstin: '',
  scheme: 'regular',
  composition_rate: 1,
  margin_scheme: true,
  categories: {
    bicycles: { hsn: '8712', rate: 5 },
    'cycle-parts': { hsn: '8714', rate: 5 },
    accessories: { hsn: '', rate: 18 },
    apparel: { hsn: '', rate: 5 },
  },
  confirmed: false,
}

const pad = (n) => String(n).padStart(2, '0')
export const thisMonth = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}
// Local month start (inclusive) and next month start (exclusive).
export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number)
  return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) }
}

export const deliveredAt = (o) => new Date(o.status_at?.delivered || o.created_at)
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v))

// The HSN code and rate used for one product: its own, else its category's.
export function taxFor(product, cost, settings) {
  const cat = settings.categories?.[product?.category] || {}
  return {
    hsn: (cost?.hsn || cat.hsn || '').trim(),
    rate: num(cost?.gst_rate) ?? num(cat.rate),
    ownRate: num(cost?.gst_rate) != null,
  }
}

// GST inside one order line. `value` = price × qty (GST included).
export function lineTax({ value, qty, rate, used, purchase, settings }) {
  if (settings.scheme === 'none') return { taxable: value, tax: 0, basis: 'none' }
  if (settings.scheme === 'composition') {
    return { taxable: value, tax: (value * (num(settings.composition_rate) ?? 0)) / 100, basis: 'composition' }
  }
  if (rate == null) return { taxable: value, tax: 0, basis: 'norate' }
  if (settings.margin_scheme && used) {
    if (purchase == null) { // unknown purchase price: GST on the full price (the safe, higher figure)
      const tax = (value * rate) / (100 + rate)
      return { taxable: value - tax, tax, basis: 'nocost' }
    }
    const margin = Math.max(value - purchase * qty, 0)
    const tax = (margin * rate) / (100 + rate)
    return { taxable: margin - tax, tax, basis: 'margin', margin }
  }
  const tax = (value * rate) / (100 + rate)
  return { taxable: value - tax, tax, basis: 'full' }
}

// Builds the month's report from delivered orders.
export function gstReport({ orders, products, costs, settings, month }) {
  const { from, to } = monthRange(month)
  const byId = new Map(products.map((p) => [String(p.id), p]))
  const costById = new Map(costs.map((c) => [String(c.product_id), c]))
  const inMonth = orders
    .filter((o) => o.status === 'delivered')
    .filter((o) => { const d = deliveredAt(o); return d >= from && d < to })
    .sort((a, b) => deliveredAt(a) - deliveredAt(b))

  const rows = new Map() // per product
  const orderRows = []
  for (const o of inMonth) {
    let oValue = 0, oTax = 0
    for (const it of o.items || []) {
      const product = byId.get(String(it.id))
      const cost = costById.get(String(it.id))
      const qty = Number(it.qty) || 0
      const value = (Number(it.price) || 0) * qty
      const used = product ? !isBrandNew(product) : false
      const { hsn, rate, ownRate } = product ? taxFor(product, cost, settings) : { hsn: '', rate: null, ownRate: false }
      const purchase = num(cost?.purchase_price)
      const t = lineTax({ value, qty, rate, used, purchase, settings })
      const key = String(it.id)
      const r = rows.get(key) || {
        id: it.id, name: product?.name || it.name, image: product?.images?.[0] || it.image, missing: !product,
        category: product?.category, used, hsn, rate, ownRate, purchase,
        qty: 0, value: 0, taxable: 0, tax: 0, margin: 0, bases: new Set(),
      }
      r.qty += qty; r.value += value; r.taxable += t.taxable; r.tax += t.tax; r.margin += t.margin || 0; r.bases.add(t.basis)
      rows.set(key, r)
      oValue += value; oTax += t.tax
    }
    orderRows.push({ number: o.order_number, at: deliveredAt(o), name: o.customer?.name || '', value: oValue, tax: oTax })
  }

  const products_ = [...rows.values()].sort((a, b) => b.tax - a.tax || b.value - a.value)
  const hsnMap = new Map()
  for (const r of products_) {
    const key = `${r.hsn || '—'}|${r.rate ?? '—'}`
    const h = hsnMap.get(key) || { hsn: r.hsn, rate: r.rate, qty: 0, value: 0, taxable: 0, tax: 0 }
    h.qty += r.qty; h.value += r.value; h.taxable += r.taxable; h.tax += r.tax
    hsnMap.set(key, h)
  }
  const sum = (list, k) => list.reduce((s, x) => s + x[k], 0)
  return {
    from, to,
    orders: orderRows,
    products: products_,
    hsn: [...hsnMap.values()].sort((a, b) => b.tax - a.tax),
    totals: { orders: orderRows.length, qty: sum(products_, 'qty'), value: sum(products_, 'value'), taxable: sum(products_, 'taxable'), tax: sum(products_, 'tax') },
    noCost: products_.filter((r) => r.bases.has('nocost')),
    noRate: products_.filter((r) => r.bases.has('norate')),
  }
}

export const categoryName = (slug) => CATEGORIES.find((c) => c.slug === slug)?.name || slug || '—'
