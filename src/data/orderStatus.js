// Order delivery steps, in order. Shared by the Track Order page, admin Orders and the Excel report.
// `value` is what is stored in the database (supabase/order-status.sql). "shipped" is shown as "Dispatched".
// `admin` is the short name in the admin, `label` what the customer sees, `message` the line under the steps.
export const ORDER_STEPS = [
  { value: 'new', admin: 'New', label: 'Order placed', message: 'We have received your order. Our team will call you shortly to confirm it.' },
  { value: 'confirmed', admin: 'Confirmed', label: 'Confirmed', message: 'Your order is confirmed. We are getting it ready.' },
  { value: 'packed', admin: 'Packed', label: 'Packed', message: 'Your order is packed and will be handed to the courier soon.' },
  { value: 'shipped', admin: 'Dispatched', label: 'Dispatched', message: 'Your order has left our store and is with the courier.' },
  { value: 'in_transit', admin: 'On the way', label: 'On the way', message: 'Your order is on its way to you.' },
  { value: 'out_for_delivery', admin: 'Out for delivery', label: 'Out for delivery', message: 'Your order will be delivered today. Please keep your phone handy.' },
  { value: 'delivered', admin: 'Delivered', label: 'Delivered', message: 'Your order has been delivered. Enjoy the ride!' },
]

export const CANCELLED = {
  value: 'cancelled', admin: 'Cancelled', label: 'Order cancelled',
  message: 'This order was cancelled. If you have a question about it, please contact us.',
}

export const ORDER_STATUSES = [...ORDER_STEPS, CANCELLED]

export const statusInfo = (s) => ORDER_STATUSES.find((x) => x.value === s)
export const statusLabel = (s) => statusInfo(s)?.admin || s
export const stepIndex = (s) => ORDER_STEPS.findIndex((x) => x.value === s)

// The step after this one, or null when delivered / cancelled.
export function nextStep(s) {
  const i = stepIndex(s)
  return i >= 0 && i < ORDER_STEPS.length - 1 ? ORDER_STEPS[i + 1] : null
}
