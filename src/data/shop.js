// Store-wide settings used by the cart and checkout.
// If you change FREE_SHIP or SHIPPING_FEE, change them in supabase/orders.sql
// (place_order function) too — the database calculates the real order total.
export const FREE_SHIP = 1499 // orders at or above this get free delivery
export const SHIPPING_FEE = 99 // delivery charge below FREE_SHIP

export const shippingFor = (subtotal) => (subtotal >= FREE_SHIP || subtotal === 0 ? 0 : SHIPPING_FEE)

export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]
