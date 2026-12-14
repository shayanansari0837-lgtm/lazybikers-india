// Shipping labels: opens a print-ready page with one 4×6 inch label per order.
// From there the admin prints it, or picks "Save as PDF" in the print dialog.
import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
import { BUSINESS } from '../../data/business'
import { formatPrice } from '../../data/products'

const MAX_ITEMS = 5

// Everything on the label comes from customer input, so it is always escaped.
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])

const phone = (p) => {
  const d = String(p || '').replace(/\D/g, '').slice(-10)
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : esc(p)
}

// Code128 barcode of the order number, as SVG markup (scannable by any barcode scanner).
function barcode(text) {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    JsBarcode(svg, String(text), { format: 'CODE128', width: 2, height: 46, margin: 0, displayValue: false, background: '#ffffff', lineColor: '#000000' })
    svg.setAttribute('class', 'barcode')
    svg.setAttribute('preserveAspectRatio', 'none')
    return svg.outerHTML
  } catch {
    return '' // never block the label if a barcode cannot be made
  }
}

// QR code (as SVG markup) of the order's Track Order link, so the customer or
// the delivery person can scan it and see the order status.
function qrCode(text) {
  try {
    const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
    const n = modules.size
    const q = 2 // white border, in modules
    let d = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(y, x)) d += `M${x + q} ${y + q}h1v1h-1z`
    const s = n + 2 * q
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`
  } catch {
    return '' // never block the label if a QR code cannot be made
  }
}

const trackUrl = (orderNumber) => `${window.location.origin}/track-order?order=${encodeURIComponent(orderNumber)}`

const date = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

// Pending → cash to collect on delivery. Paid → nothing to collect. Prices of items are never shown.
function payment(o) {
  if (o.payment_status === 'paid') return '<div class="pay pay-paid">PAID</div>'
  if (o.payment_status === 'refunded') return '<div class="pay pay-paid">REFUNDED · DO NOT COLLECT</div>'
  return `<div class="pay pay-cod">COLLECT ${esc(formatPrice(o.total))}</div>`
}

function label(o) {
  const c = o.customer || {}
  const items = o.items || []
  const totalQty = items.reduce((n, i) => n + (Number(i.qty) || 0), 0)
  const shown = items.slice(0, MAX_ITEMS)
  const more = items.length - shown.length
  const addr = [c.address1, c.address2].filter(Boolean).map(esc).join('<br>')
  const courier = [o.courier, o.tracking_number && `#${o.tracking_number}`].filter(Boolean).map(esc).join(' ')

  return `
  <section class="label">
    <header>
      <div class="brand">LAZY BIKERS<span>INDIA</span></div>
      <div class="order">
        <small>ORDER DATE</small>
        <strong>${esc(date(o.created_at))}</strong>
      </div>
    </header>

    <div class="code">
      <div class="bar-code">${barcode(o.order_number)}<span>${esc(o.order_number)}</span></div>
      <div class="qr-code">${qrCode(trackUrl(o.order_number))}<small>SCAN TO TRACK</small></div>
    </div>

    <div class="to">
      <small>SHIP TO</small>
      <div class="name">${esc(c.name)}</div>
      <div class="addr">${addr}${c.landmark ? `<br>Landmark: ${esc(c.landmark)}` : ''}</div>
      <div class="city">${esc(c.city)}, ${esc(c.state)} – <b>${esc(c.pincode)}</b></div>
      <div class="phone">☎ ${phone(c.phone)}</div>
    </div>

    <div class="items">
      <small>ITEMS (${totalQty})</small>
      <ul>
        ${shown.map((i) => `<li><span>${esc(i.name)}${i.variant ? ` <em>· ${esc(i.variant)}</em>` : ''}</span><b>× ${esc(i.qty)}</b></li>`).join('')}
        <li class="more" data-more="${more}"${more > 0 ? '' : ' hidden'}>+ ${more} more item${more === 1 ? '' : 's'}</li>
      </ul>
    </div>

    ${payment(o)}
    ${courier ? `<div class="courier">Courier: ${courier}</div>` : ''}

    <footer>
      <small>FROM</small>
      <div><b>Lazy Bikers India</b> · ☎ ${phone(BUSINESS.phone)}</div>
      <div>${esc(BUSINESS.address)}</div>
    </footer>
  </section>`
}

const CSS = `
  @page { size: 4in 6in; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #e9e6df; }
  .bar { position: sticky; top: 0; z-index: 1; display: flex; gap: 14px; align-items: center; justify-content: center; flex-wrap: wrap;
    padding: 12px 16px; background: #14171c; color: #fff; font-size: 14px; }
  .bar button { font: inherit; font-weight: 700; padding: 9px 18px; border: 0; border-radius: 6px; background: #fff; color: #14171c; cursor: pointer; }
  .sheet { display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 24px 0 40px; }
  .label { width: 4in; height: 6in; background: #fff; border: 2px solid #000; padding: 0.14in; display: flex; flex-direction: column; gap: 0.08in; overflow: hidden; }
  small { display: block; font-size: 8pt; font-weight: 700; letter-spacing: 1px; color: #333; }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding-bottom: 0.08in; border-bottom: 2px solid #000; }
  .brand { font-size: 13pt; font-weight: 900; letter-spacing: 0.5px; line-height: 1; white-space: nowrap; }
  .brand span { display: block; font-size: 7pt; letter-spacing: 4px; margin-top: 3px; }
  .order { text-align: right; }
  .order strong { display: block; font-size: 11pt; font-weight: 700; margin-top: 2px; white-space: nowrap; }
  .code { display: flex; align-items: center; gap: 0.12in; padding-bottom: 0.06in; border-bottom: 2px solid #000; }
  .bar-code { flex: 1; min-width: 0; text-align: center; }
  .code .barcode { display: block; width: 100%; height: 0.55in; }
  .bar-code span { display: block; font-family: 'Courier New', monospace; font-size: 12.5pt; font-weight: 900; margin-top: 3px; white-space: nowrap; }
  .qr-code { width: 0.8in; flex-shrink: 0; text-align: center; }
  .qr-code .qr { display: block; width: 0.8in; height: 0.8in; }
  .qr-code small { font-size: 5.5pt; letter-spacing: 0.3px; margin-top: 1px; white-space: nowrap; }
  .to { padding-bottom: 0.08in; border-bottom: 1px dashed #000; }
  .to .name { font-size: 15pt; font-weight: 900; margin: 3px 0 2px; line-height: 1.15; }
  .to .addr, .to .city { font-size: 10.5pt; line-height: 1.3; }
  .to .city b { font-size: 13pt; letter-spacing: 1px; }
  .to .phone { font-size: 12pt; font-weight: 700; margin-top: 3px; }
  .items { flex: 1; min-height: 0; overflow: hidden; }
  .items ul { list-style: none; margin-top: 3px; }
  .items li { display: flex; justify-content: space-between; gap: 8px; font-size: 9.5pt; line-height: 1.3; padding: 1px 0; }
  .items li em { font-style: normal; color: #333; }
  .items li b { white-space: nowrap; }
  .items li.more { font-style: italic; }
  .items li[hidden] { display: none; }
  .pay { text-align: center; font-size: 15pt; font-weight: 900; padding: 0.06in; letter-spacing: 0.5px; }
  .pay-cod { background: #000; color: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pay-paid { border: 2px solid #000; }
  .courier { font-size: 9.5pt; font-weight: 700; text-align: center; }
  footer { border-top: 2px solid #000; padding-top: 0.06in; font-size: 8pt; line-height: 1.3; }
  @media print {
    body { background: #fff; }
    .bar { display: none; }
    .sheet { display: block; padding: 0; }
    .label { break-after: page; page-break-after: always; }
    .label:last-child { break-after: auto; page-break-after: auto; }
  }
`

// Opens the labels in a new tab and shows the print dialog.
// Returns false if the browser blocked the new tab.
export function openLabels(orders) {
  const win = window.open('', '_blank')
  if (!win) return false
  const n = orders.length
  const title = n === 1 ? `Label ${orders[0].order_number}` : `${n} shipping labels`
  win.document.open()
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body>
    <div class="bar">
      <span>${n} label${n === 1 ? '' : 's'} · 4×6 inch</span>
      <button onclick="window.print()">Print / Save as PDF</button>
      <span>To download: choose <b>Save as PDF</b> as the printer.</span>
    </div>
    <main class="sheet">${orders.map(label).join('')}</main>
    <script>
      // If a long address leaves too little room, drop items from the end and count them in "+ N more items".
      function fitItems() {
        document.querySelectorAll('.items').forEach(function (box) {
          var more = box.querySelector('.more')
          var n = Number(more.dataset.more) || 0
          var rows = box.querySelectorAll('li:not(.more)')
          for (var i = rows.length - 1; i > 0 && box.scrollHeight > box.clientHeight + 1; i--) {
            rows[i].remove()
            n++
            more.hidden = false
            more.textContent = '+ ' + n + ' more item' + (n === 1 ? '' : 's')
          }
        })
      }
      window.addEventListener('load', function () { fitItems(); setTimeout(function () { window.print() }, 300) })
    </script>
  </body></html>`)
  win.document.close()
  return true
}
