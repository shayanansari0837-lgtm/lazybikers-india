// Business details used on the About, Contact and policy pages.
// Change them here and every page updates. Leave a value empty ('') to hide it.
import { FREE_SHIP, SHIPPING_FEE } from './shop'

export const BUSINESS = {
  name: 'Lazy Bikers India',
  email: 'shayanansari0837@gmail.com', // main email: Contact page, footer and policy pages
  email2: '', // optional second email for the Contact page; '' hides it
  phone: '9833585632', // 10 digits
  whatsapp: '9833585632', // 10 digits; usually the same as phone
  address: 'Vital Nursing Home, Shop 4 and 5, Daulat Complex, Phatte Bapurao Marg, Near Navjeevan CHS, Grant Road East, Mumbai', // full shop address
  city: 'Mumbai',
  hours: '', // e.g. 'Mon–Sat, 10 am – 7 pm'
  gstin: '',
  mapUrl: '', // Google Maps link of the shop
}

export const POLICY = {
  updated: '4 December 2026',
  returnDays: 7,
  deliveryDays: '3–5 business days',
  dispatchDays: '1–2 business days',
  refundDays: '5–7 business days',
  reportDamageHours: 48,
  freeShipAbove: FREE_SHIP,
  shippingFee: SHIPPING_FEE,
}
