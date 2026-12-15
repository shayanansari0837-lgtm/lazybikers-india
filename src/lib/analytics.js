// Anonymous visit analytics for the admin "Analytics" tab.
// Records which page was opened, the page type, where the visitor came from and
// the device type, under the same anonymous visitor id as the saved cart.
// Never records the IP address, location or name. Failures are silent: the
// shop must keep working even if analytics is not set up in Supabase.
import { supabase } from './supabase'
import { visitorId } from './visitor'
import { gaItem, gaPageView, gaSend } from './ga'

const SESSION_KEY = 'lb-session'
const SESSION_IDLE_MS = 30 * 60 * 1000 // a new visit starts after 30 minutes without activity

const BOT_RE = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|whatsapp\/|pingdom|gtmetrix/i

// Visits are skipped for bots, for local testing and for logged-in admins (see trackPageView).
function isTrackable() {
  try {
    if (localStorage.getItem('lb-track-anyway') === '1') return true // for testing only
    if (navigator.webdriver || BOT_RE.test(navigator.userAgent)) return false
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return false
    return true
  } catch {
    return false
  }
}

const randomId = () => (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 24)

// Where the visitor came from: ?utm_source=… first, else the referring website.
function sourceOf() {
  try {
    const utm = new URLSearchParams(location.search).get('utm_source')
    if (utm) return utm.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'direct'
    if (!document.referrer) return 'direct'
    const host = new URL(document.referrer).hostname.replace(/^www\./, '').toLowerCase()
    if (host === location.hostname.replace(/^www\./, '')) return null // moved inside the shop
    const known = [
      [/(^|\.)google\./, 'google'], [/(^|\.)bing\.com$/, 'bing'], [/(^|\.)duckduckgo\.com$/, 'duckduckgo'], [/(^|\.)yahoo\./, 'yahoo'],
      [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
      [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
      [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'twitter'], [/(^|\.)linkedin\.com$/, 'linkedin'], [/(^|\.)justdial\.com$/, 'justdial'],
    ]
    return known.find(([re]) => re.test(host))?.[1] || host.slice(0, 40)
  } catch {
    return 'direct'
  }
}

// The current visit (session). Keeps the source of the visit's first page.
function session() {
  const now = Date.now()
  let s = null
  try { s = JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { /* ignore */ }
  const source = sourceOf()
  if (!s || !s.id || now - (s.last || 0) > SESSION_IDLE_MS || (source && source !== 'direct' && source !== s.source)) {
    s = { id: randomId(), source: source || 'direct' }
  }
  s.last = now
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)) } catch { /* ignore */ }
  return s
}

function device() {
  const ua = navigator.userAgent
  const tablet = /iPad|Tablet|PlayBook|Silk|Kindle/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) // iPadOS reports itself as a Mac
  const mobile = !tablet && /Mobi|iPhone|iPod|Android/i.test(ua)
  const os = /Android/i.test(ua) ? 'android'
    : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios'
    : /Windows/i.test(ua) ? 'windows'
    : /Mac OS X|Macintosh/i.test(ua) ? 'mac'
    : /CrOS/i.test(ua) ? 'chromeos'
    : /Linux/i.test(ua) ? 'linux' : 'other'
  const browser = /Edg\//.test(ua) ? 'edge' : /OPR\/|Opera/.test(ua) ? 'opera' : /SamsungBrowser/.test(ua) ? 'samsung'
    : /Firefox\//.test(ua) ? 'firefox' : /Chrome\/|CriOS/.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other'
  return { device: tablet ? 'tablet' : mobile ? 'mobile' : 'desktop', os, browser }
}

// Page type + product / collection from the address.
function pageInfo(path) {
  const parts = path.split('/').filter(Boolean)
  const [a, b] = parts
  if (!a) return { page_type: 'home' }
  if (a === 'product' && b) return { page_type: 'product', product_slug: decodeURIComponent(b).slice(0, 120) }
  if (a === 'collections' && b) return { page_type: 'collection', collection: decodeURIComponent(b).slice(0, 60) }
  if (a === 'shop') return { page_type: 'shop' }
  if (a === 'checkout') return { page_type: 'checkout' }
  if (a === 'track-order') return { page_type: 'track' }
  if (a === 'about' || a === 'contact') return { page_type: a }
  if (a === 'policies') return { page_type: 'policy' }
  return { page_type: 'other' }
}

function send(row) {
  if (!supabase) return
  supabase.rpc('log_visit', { p: row }).then(({ error }) => {
    // Not set up yet (analytics.sql not run) or blocked: stay silent for customers.
    if (error && import.meta.env.DEV) console.info('[analytics]', error.message)
  }, () => {})
}

let lastKey = ''
let lastAt = 0
let adminCheck = null

// True when someone is logged in to the admin in this browser: their visits are not counted.
function isAdmin() {
  if (!supabase) return Promise.resolve(false)
  adminCheck ||= supabase.auth.getSession().then(({ data }) => Boolean(data?.session), () => false)
  return adminCheck
}
supabase?.auth.onAuthStateChange(() => { adminCheck = null })

function base(kind, path) {
  const visitor = visitorId()
  if (!visitor) return null
  const s = session()
  return { kind, visitor_id: visitor, session_id: s.id, path: path.slice(0, 300), source: s.source, ...device() }
}

// Call on every page change.
export async function trackPageView(pathname) {
  if (!isTrackable()) return
  const now = Date.now()
  if (pathname === lastKey && now - lastAt < 2000) return // same page fired twice (e.g. React dev mode)
  lastKey = pathname
  lastAt = now
  if (await isAdmin()) return
  const row = base('view', pathname)
  if (row) send({ ...row, ...pageInfo(pathname) })
  gaPageView()
}

// Part 2: shop actions (see supabase/analytics-2.sql). Recorded on the current page.
async function trackEvent(kind, extra = {}) {
  if (!isTrackable()) return
  const path = location.pathname // the page it happened on, before any navigation that follows
  if (await isAdmin()) return
  const row = base(kind, path)
  if (row) send({ ...row, ...pageInfo(path), ...extra })
}

// A product was added to the cart (from any page). Also tells Google Analytics.
export function trackAddToCart(product, variant = null, qty = 1) {
  trackEvent('add_to_cart', { product_slug: product.slug, qty, variant: variant || null })
  gaAddToCart(product, variant, qty)
}

// A valid phone number was typed at checkout. Only the fact is recorded, not the details.
export function trackCheckoutDetails() {
  trackEvent('checkout_details')
}

// A shop search: the words typed and how many products matched. Each search once per page.
let lastSearch = ''
export function trackSearch(term, results) {
  const t = String(term || '').trim().toLowerCase().replace(/\d{4,}/g, '#').slice(0, 80) // hide phone-like numbers
  const key = location.pathname + '|' + t
  if (t.length < 2 || key === lastSearch) return
  lastSearch = key
  trackEvent('search', { search_term: t, results })
}

// Taps on the shop's WhatsApp chat links (wa.me/<number>) and phone links (tel:), anywhere on the site.
// Share-to-WhatsApp links (wa.me/?text=…) have no number and are not counted.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('a[href]')
    if (!a) return
    const href = a.getAttribute('href') || ''
    const contact = /^tel:/i.test(href) ? 'call'
      : /^https?:\/\/(wa\.me\/\d|api\.whatsapp\.com\/send\?phone=\d)/i.test(href) ? 'whatsapp' : null
    if (contact) trackEvent('contact', { contact })
  }, true)
}

// Call once when an order is placed, so the admin can see what this visitor viewed before ordering.
export async function trackOrder(orderNumber) {
  if (!isTrackable() || !orderNumber) return
  if (await isAdmin()) return
  const row = base('order', '/checkout')
  if (row) send({ ...row, page_type: 'checkout', order_number: String(orderNumber).slice(0, 40) })
}

// ---- Google Analytics shopping events (same checks as above) ----

// Product and checkout pages call these before the layout sends the page view, so
// wait one tick: Google then receives the page view first.
async function gaAllowed() {
  if (!isTrackable() || (await isAdmin())) return false
  await new Promise((r) => setTimeout(r, 0))
  return true
}

// Product page opened.
export async function gaViewItem(product, variant = null) {
  if (!(await gaAllowed())) return
  gaSend('view_item', { currency: 'INR', value: Number(product.price) || 0, items: [gaItem(product, variant)] })
}

// Product added to the cart (called by trackAddToCart).
async function gaAddToCart(product, variant = null, qty = 1) {
  if (!(await gaAllowed())) return
  gaSend('add_to_cart', { currency: 'INR', value: (Number(product.price) || 0) * qty, items: [gaItem(product, variant, qty)] })
}

// Checkout page opened with items in the cart. `items` are cart items.
export async function gaBeginCheckout(items, value) {
  if (!items.length || !(await gaAllowed())) return
  gaSend('begin_checkout', { currency: 'INR', value, items: items.map((i) => gaItem(i, i.variant, i.qty)) })
}

// Order placed. Only the order number and amounts are sent, never customer details.
export async function gaPurchase(orderNumber, items, total, shipping) {
  if (!orderNumber || !(await gaAllowed())) return
  gaSend('purchase', {
    transaction_id: String(orderNumber),
    currency: 'INR',
    value: Number(total) || 0,
    shipping: Number(shipping) || 0,
    items: items.map((i) => gaItem(i, i.variant, i.qty)),
  })
}
