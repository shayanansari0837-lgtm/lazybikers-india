// Orders report: builds an Excel file (Summary, Orders, Items sheets) in the browser.
import writeXlsxFile from 'write-excel-file/browser'

import { ORDER_STATUSES } from '../../data/orderStatus'

const STATUS_LABEL = Object.fromEntries(ORDER_STATUSES.map((s) => [s.value, s.admin]))
const PAYMENT_LABEL = { pending: 'Pending', paid: 'Paid', refunded: 'Refunded' }

const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Returns { from, to } as local Date objects (to is exclusive), or null for "all".
export function rangeFor(kind, customFrom, customTo) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
  switch (kind) {
    case 'today':
      return { from: today, to: addDays(today, 1) }
    case 'week': {
      const monday = addDays(today, -((today.getDay() + 6) % 7))
      return { from: monday, to: addDays(today, 1) }
    }
    case 'month':
      return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: addDays(today, 1) }
    case 'last7':
    case 'last30':
    case 'last90': // the last N days, today included
      return { from: addDays(today, -(Number(kind.slice(4)) - 1)), to: addDays(today, 1) }
    case 'lastMonth':
      return { from: new Date(today.getFullYear(), today.getMonth() - 1, 1), to: new Date(today.getFullYear(), today.getMonth(), 1) }
    case 'custom': {
      if (!customFrom || !customTo) return undefined
      const [fy, fm, fd] = customFrom.split('-').map(Number)
      const [ty, tm, td] = customTo.split('-').map(Number)
      return { from: new Date(fy, fm - 1, fd), to: new Date(ty, tm - 1, td + 1) }
    }
    default:
      return null
  }
}

export function filterOrders(orders, range, status) {
  return orders
    .filter((o) => (status ? o.status === status : true))
    .filter((o) => {
      if (!range) return true
      const t = new Date(o.created_at)
      return t >= range.from && t < range.to
    })
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
}

const head = (value) => ({ value, fontWeight: 'bold', backgroundColor: '#14171C', textColor: '#FFFFFF' })
const money = (n) => ({ value: Number(n) || 0, type: Number, format: '₹#,##0' })
const when = (iso) => ({ value: new Date(iso), type: Date, format: 'dd-mmm-yyyy hh:mm' })

export async function downloadOrdersReport(orders, { range, label, status }) {
  const counted = orders.filter((o) => o.status !== 'cancelled')
  const revenue = counted.reduce((n, o) => n + Number(o.total), 0)

  /* ----- Summary ----- */
  const best = new Map()
  for (const o of counted) {
    for (const i of o.items) {
      const b = best.get(i.id) || { name: i.name, qty: 0, value: 0 }
      b.qty += i.qty
      b.value += i.price * i.qty
      best.set(i.id, b)
    }
  }
  const top = [...best.values()].sort((a, b) => b.qty - a.qty || b.value - a.value).slice(0, 10)

  const period = range ? `${ymd(range.from)} to ${ymd(new Date(range.to.getTime() - 86400000))}` : 'All orders'
  const summary = [
    [{ value: 'Lazy Bikers India — Orders report', fontWeight: 'bold', fontSize: 14 }, ''],
    ['Period', `${label} (${period})`],
    ['Status filter', status ? STATUS_LABEL[status] : 'All statuses'],
    ['Downloaded on', { value: new Date(), type: Date, format: 'dd-mmm-yyyy hh:mm' }],
    ['', ''],
    [head('Overview'), head('')],
    ['Total orders', orders.length],
    ['Orders (excluding cancelled)', counted.length],
    ['Total sales (excluding cancelled)', money(revenue)],
    ['Average order value', money(counted.length ? revenue / counted.length : 0)],
    ['Delivery charges collected', money(counted.reduce((n, o) => n + Number(o.shipping), 0))],
    ['', ''],
    [head('Orders by status'), head('Count')],
    ...Object.entries(STATUS_LABEL).map(([k, l]) => [l, orders.filter((o) => o.status === k).length]),
    ['', ''],
    [head('Payment'), head('Count')],
    ...Object.entries(PAYMENT_LABEL).map(([k, l]) => [l, orders.filter((o) => o.payment_status === k).length]),
    ['', ''],
    [head('Top products (excluding cancelled)'), head('Units sold'), head('Sales')],
    ...(top.length ? top.map((t) => [t.name, t.qty, money(t.value)]) : [['No sales in this period', '', '']]),
  ]

  /* ----- Orders ----- */
  const orderCols = ['Order no.', 'Date', 'Customer', 'Phone', 'Email', 'Address', 'City', 'State', 'Pincode', 'GSTIN', 'Business name',
    'Products', 'Items', 'Subtotal', 'Delivery', 'Total', 'Status', 'Payment', 'Customer note', 'Private note']
  const orderRows = orders.map((o) => {
    const c = o.customer || {}
    return [
      o.order_number, when(o.created_at), c.name || '', c.phone ? '+91 ' + c.phone : '', c.email || '',
      [c.address1, c.address2, c.landmark && `Landmark: ${c.landmark}`].filter(Boolean).join(', '),
      c.city || '', c.state || '', c.pincode || '', c.gstin || '', c.business || '',
      o.items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} ×${i.qty}`).join(', '),
      o.items.reduce((n, i) => n + i.qty, 0),
      money(o.subtotal), money(o.shipping), money(o.total),
      STATUS_LABEL[o.status] || o.status, PAYMENT_LABEL[o.payment_status] || o.payment_status,
      c.note || '', o.admin_note || '',
    ]
  })

  /* ----- Items ----- */
  const itemCols = ['Order no.', 'Date', 'Customer', 'Product', 'Option', 'Qty', 'Price', 'Line total', 'Order status']
  const itemRows = orders.flatMap((o) =>
    o.items.map((i) => [
      o.order_number, when(o.created_at), o.customer?.name || '', i.name, i.variant || '', i.qty,
      money(i.price), money(i.price * i.qty), STATUS_LABEL[o.status] || o.status,
    ]),
  )

  const empty = (cols) => [cols.map((c, n) => (n === 0 ? 'No orders in this period' : ''))]
  const fileName = range
    ? `lazy-bikers-orders-${ymd(range.from)}-to-${ymd(new Date(range.to.getTime() - 86400000))}.xlsx`
    : `lazy-bikers-orders-all-${ymd(new Date())}.xlsx`

  await writeXlsxFile([
    { sheet: 'Summary', data: summary, columns: [{ width: 38 }, { width: 34 }, { width: 14 }] },
    {
      sheet: 'Orders',
      data: [orderCols.map(head), ...(orderRows.length ? orderRows : empty(orderCols))],
      columns: [16, 18, 22, 16, 26, 44, 16, 18, 10, 18, 22, 50, 7, 12, 10, 12, 12, 10, 30, 30].map((width) => ({ width })),
      stickyRowsCount: 1,
    },
    {
      sheet: 'Items',
      data: [itemCols.map(head), ...(itemRows.length ? itemRows : empty(itemCols))],
      columns: [16, 18, 22, 36, 16, 6, 12, 12, 13].map((width) => ({ width })),
      stickyRowsCount: 1,
    },
  ]).toFile(fileName)

  return fileName
}

/* ---------------- Carts report ---------------- */

export function filterCarts(carts, range, status) {
  return carts
    .filter((c) => (status ? c.status === status : true))
    .filter((c) => {
      if (!range) return true
      const t = new Date(c.updated_at)
      return t >= range.from && t < range.to
    })
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
}

const CART_STATUS = { browsing: 'Browsing', checkout: 'Checkout started' }

export async function downloadCartsReport(carts, { range, label, status }) {
  const value = carts.reduce((n, c) => n + Number(c.value), 0)
  const withPhone = carts.filter((c) => c.contact?.phone)

  const wanted = new Map()
  for (const c of carts) {
    for (const i of c.items) {
      const w = wanted.get(i.id) || { name: i.name, carts: 0, qty: 0, value: 0 }
      w.carts += 1
      w.qty += i.qty
      w.value += i.price * i.qty
      wanted.set(i.id, w)
    }
  }
  const top = [...wanted.values()].sort((a, b) => b.carts - a.carts || b.qty - a.qty).slice(0, 10)

  const period = range ? `${ymd(range.from)} to ${ymd(new Date(range.to.getTime() - 86400000))}` : 'All saved carts'
  const summary = [
    [{ value: 'Lazy Bikers India — Carts report (not ordered yet)', fontWeight: 'bold', fontSize: 14 }, ''],
    ['Last active', `${label} (${period})`],
    ['Status filter', status ? CART_STATUS[status] : 'All'],
    ['Downloaded on', { value: new Date(), type: Date, format: 'dd-mmm-yyyy hh:mm' }],
    ['', ''],
    [head('Overview'), head('')],
    ['Carts', carts.length],
    ['Checkout started (with phone number)', withPhone.length],
    ['Browsing only (no contact details)', carts.length - withPhone.length],
    ['Total value in carts', money(value)],
    ['Average cart value', money(carts.length ? value / carts.length : 0)],
    ['', ''],
    [head('Most wanted products'), head('In carts'), head('Units'), head('Value')],
    ...(top.length ? top.map((t) => [t.name, t.carts, t.qty, money(t.value)]) : [['No carts in this period', '', '', '']]),
  ]

  const label4 = (c) => c.contact?.name || 'Visitor #' + c.visitor_id.slice(0, 4).toUpperCase()
  const cartCols = ['Customer', 'Phone', 'Email', 'City', 'Status', 'Products', 'Items', 'Cart value', 'Last active', 'First added']
  const cartRows = carts.map((c) => [
    label4(c), c.contact?.phone ? '+91 ' + c.contact.phone : '', c.contact?.email || '', c.contact?.city || '',
    CART_STATUS[c.status] || c.status,
    c.items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} ×${i.qty}`).join(', '),
    c.item_count, money(c.value), when(c.updated_at), when(c.created_at),
  ])

  const itemCols = ['Customer', 'Phone', 'Product', 'Option', 'Qty', 'Price', 'Line total', 'Last active']
  const itemRows = carts.flatMap((c) =>
    c.items.map((i) => [
      label4(c), c.contact?.phone ? '+91 ' + c.contact.phone : '', i.name, i.variant || '', i.qty,
      money(i.price), money(i.price * i.qty), when(c.updated_at),
    ]),
  )

  const empty = (cols) => [cols.map((c, n) => (n === 0 ? 'No carts in this period' : ''))]
  const fileName = range
    ? `lazy-bikers-carts-${ymd(range.from)}-to-${ymd(new Date(range.to.getTime() - 86400000))}.xlsx`
    : `lazy-bikers-carts-all-${ymd(new Date())}.xlsx`

  await writeXlsxFile([
    { sheet: 'Summary', data: summary, columns: [{ width: 40 }, { width: 34 }, { width: 10 }, { width: 14 }] },
    {
      sheet: 'Carts',
      data: [cartCols.map(head), ...(cartRows.length ? cartRows : empty(cartCols))],
      columns: [22, 16, 26, 16, 18, 50, 7, 12, 18, 18].map((width) => ({ width })),
      stickyRowsCount: 1,
    },
    {
      sheet: 'Items',
      data: [itemCols.map(head), ...(itemRows.length ? itemRows : empty(itemCols))],
      columns: [22, 16, 36, 16, 6, 12, 12, 18].map((width) => ({ width })),
      stickyRowsCount: 1,
    },
  ]).toFile(fileName)

  return fileName
}
