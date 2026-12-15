// Google Analytics 4. Runs next to our own analytics (analytics.js) and follows
// the same rules: nothing is sent for bots, local testing or logged-in admins.
// The Google script is only loaded the first time something is sent.
// No name, phone, email or address is ever sent to Google.
import { conditionLabel } from '../data/products'

export const GA_ID = 'G-QBNMT2D4QC'

let loaded = false
let lastUrl = ''

function load() {
  if (loaded) return
  loaded = true
  window.dataLayer = window.dataLayer || []
  // gtag must push the `arguments` object itself, as Google's snippet does.
  window.gtag = function gtag() { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  // Page views are sent by us on every page change (see gaPageView), not by gtag.
  window.gtag('config', GA_ID, { send_page_view: false })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(s)
}

// Only call after the shared checks in analytics.js have passed.
export function gaSend(name, params) {
  try {
    load()
    window.gtag('event', name, params)
  } catch {
    /* never break the shop */
  }
}

// One page view per page change. The first page keeps the real referrer (Google,
// Instagram…), later pages name the previous page of the shop.
export function gaPageView() {
  const url = location.href
  gaSend('page_view', {
    page_location: url,
    page_referrer: lastUrl || document.referrer || undefined,
    page_title: document.title,
  })
  lastUrl = url
}

// A product as Google's shopping reports expect it.
export function gaItem(p, variant = null, qty = 1) {
  return {
    item_id: p.slug || p.id,
    item_name: p.name,
    ...(p.brand && { item_brand: p.brand }),
    ...(p.category && { item_category: p.category }),
    ...(p.tags && { item_category2: conditionLabel(p) }),
    ...(variant && { item_variant: variant }),
    price: Number(p.price) || 0,
    quantity: qty,
  }
}
