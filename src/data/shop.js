// Store-wide settings used by the cart and checkout.
// Delivery is free in Mumbai. Outside Mumbai, transport is charged at actual cost and
// confirmed on the call, so the website never adds a delivery charge.
// If this changes, change the place_order function in Supabase too (supabase/free-delivery.sql).
export const shippingFor = () => 0
export const DELIVERY_NOTE = 'Free doorstep delivery in Mumbai. Outside Mumbai, transport is charged at actual cost — we confirm it on the call.'

export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]
