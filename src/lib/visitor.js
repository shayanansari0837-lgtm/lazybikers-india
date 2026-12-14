// Anonymous id for this browser (no name, no IP). Used for saved carts and for
// anonymous visit analytics, so both can be matched in the admin.
export function visitorId() {
  try {
    let id = localStorage.getItem('lb-visitor')
    if (!id || !/^[a-z0-9]{16,40}$/.test(id)) {
      id = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 32)
      localStorage.setItem('lb-visitor', id)
    }
    return id
  } catch {
    return null
  }
}
