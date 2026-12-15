// Orders placed on this device (number + phone), so "Track your order" opens straight away
// without typing the phone number again. Kept only in this browser; the newest 5.
const KEY = 'lb-my-orders'

export function myOrders() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.filter((o) => o && /^LB-/.test(o.number) && /^\d{10}$/.test(o.phone)) : []
  } catch {
    return []
  }
}

export function rememberOrder(number, phone) {
  try {
    const list = [{ number, phone, at: new Date().toISOString() }, ...myOrders().filter((o) => o.number !== number)].slice(0, 5)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage unavailable */
  }
}

export const findMyOrder = (number) => myOrders().find((o) => o.number.toUpperCase() === String(number || '').trim().toUpperCase())
