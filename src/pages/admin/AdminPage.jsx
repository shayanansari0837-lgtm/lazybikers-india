import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useProducts } from '../../context/ProductsContext'
import { BRAND_NEW_TAG, CATEGORIES, conditionLabel, formatPrice } from '../../data/products'
import { CloseIcon, EditIcon, EyeIcon, LogoutIcon, PlusIcon, SearchIcon, TrashIcon, UploadIcon } from '../../components/Icons'
import ImportExcel from './ImportExcel'
import Carts from './Carts'
import Analytics from './Analytics'
import Devices from './Devices'
import Gst from './Gst'
import Orders from './Orders'
import PasswordInput from './PasswordInput'
import ProductForm from './ProductForm'
import Team from './Team'
import './Admin.css'

// /admin — login with the Supabase admin account, then manage products.
export default function AdminPage() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [me, setMe] = useState(null) // { status, name, email, role } from the database
  const [notice, setNotice] = useState('') // shown on the login screen after a forced logout

  useEffect(() => {
    document.title = 'Admin | Lazy Bikers India'
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  // Ask the database who this login is (owner / staff / not allowed / logged out by the owner).
  const checkMe = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_me')
    if (error) {
      // team.sql not run yet: keep working the old way (any login is admin).
      if (error.code === 'PGRST202' || /admin_me/.test(error.message)) setMe({ status: 'ok', role: 'legacy' })
      return
    }
    if (data.status === 'session_ended') {
      setNotice('You were logged out of the admin panel from the owner’s device.')
      await supabase.auth.signOut({ scope: 'local' })
      setMe(null)
      return
    }
    setMe(data)
  }, [])

  useEffect(() => {
    if (!userId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- check access right after login
    checkMe()
    const t = setInterval(checkMe, 30000)
    window.addEventListener('focus', checkMe)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', checkMe)
      setMe(null)
    }
  }, [userId, checkMe])

  if (!supabase) {
    return (
      <div className="adm-center">
        <div className="adm-card adm-narrow">
          <h2>Database not connected</h2>
          <p className="adm-muted">
            The Supabase keys are missing. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to the <code>.env</code> file (or to Vercel → Settings →
            Environment Variables) and reload.
          </p>
        </div>
      </div>
    )
  }
  if (session === undefined) return <div className="adm-center adm-muted">Loading…</div>
  if (!session) return <Login notice={notice} onTyping={() => setNotice('')} />
  if (!me) return <div className="adm-center adm-muted">Checking access…</div>
  if (me.status !== 'ok') {
    return (
      <div className="adm-center">
        <div className="adm-card adm-narrow">
          <h2>No admin access</h2>
          <p className="adm-muted">
            You are logged in as <strong>{session.user.email}</strong>, but this account is not in the team, or it has been turned off.
            Ask the owner to add you in Admin → Team.
          </p>
          <button className="adm-btn adm-btn-dark adm-full" onClick={() => supabase.auth.signOut({ scope: 'local' })}>Log out</button>
        </div>
      </div>
    )
  }
  return <Dashboard email={session.user.email} me={me} onMeChanged={checkMe} />
}

/* ---------------- Login ---------------- */

function Login({ notice, onTyping }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    onTyping()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message)
    setBusy(false)
  }

  return (
    <div className="adm-center">
      <form className="adm-card adm-narrow adm-login" onSubmit={submit}>
        <p className="adm-eyebrow">Lazy Bikers India</p>
        <h1>Admin login</h1>
        <p className="adm-muted">Sign in to add and manage your products.</p>
        {notice && <p className="adm-warn">{notice}</p>}

        <label className="adm-field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label className="adm-field">
          <span>Password</span>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" required />
        </label>

        {error && <p className="adm-error">{error}</p>}
        <button className="adm-btn adm-btn-dark adm-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="adm-link adm-back">← Back to website</Link>
      </form>
    </div>
  )
}

/* ---------------- Dashboard ---------------- */

function Dashboard({ email, me, onMeChanged }) {
  const { products, error: loadError, reload } = useProducts()
  const [view, setView] = useState(null) // null = list, { product } = edit, { product: null } = new, { import: 'new' | 'used' } = Excel
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('')
  const [cond, setCond] = useState('') // '' | 'new' | 'used'
  const [toast, setToast] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const isOwner = me.role === 'owner'
  const canProducts = me.role !== 'staff' // staff cannot see or change products
  const canAnalytics = isOwner || me.role === 'legacy' // analytics: owner only (or the single admin before team.sql)
  const home = canProducts ? 'products' : 'orders'
  const [section, setSection] = useState(home) // 'products' | 'orders' | 'carts' | 'team' | 'devices'
  const [newOrders, setNewOrders] = useState(0)

  // Count new orders for the badge on the Orders tab.
  useEffect(() => {
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'new')
      .then(({ count, error }) => { if (!error) setNewOrders(count || 0) })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const stats = useMemo(() => ({
    total: products.length,
    bikes: products.filter((p) => p.category === 'bicycles').length,
    sale: products.filter((p) => p.mrp > p.price).length,
    low: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
    soldOut: products.filter((p) => p.stock != null && p.stock <= 0).length,
  }), [products])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products
      .filter((p) => (cat ? p.category === cat : true))
      .filter((p) => (cond ? (cond === 'new') === p.tags.includes(BRAND_NEW_TAG) : true))
      .filter((p) => (q ? [p.name, p.brand, p.type].join(' ').toLowerCase().includes(q) : true))
      .sort((a, b) => b.id - a.id)
  }, [products, query, cat, cond])

  // Multi-select for deleting several products at once
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const chosen = products.filter((p) => selected.has(p.id))
  const allVisibleChosen = list.length > 0 && list.every((p) => selected.has(p.id))

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allVisibleChosen) list.forEach((p) => next.delete(p.id))
      else list.forEach((p) => next.add(p.id))
      return next
    })
  }

  async function removeSelected() {
    if (!chosen.length) return
    const names = chosen.slice(0, 8).map((p) => '• ' + p.name).join('\n') + (chosen.length > 8 ? `\n…and ${chosen.length - 8} more` : '')
    const plural = chosen.length === 1 ? '' : 's'
    if (!window.confirm(`Delete ${chosen.length} product${plural}?\n\n${names}\n\nThey will be removed from the website. This cannot be undone.`)) return
    setBulkBusy(true)
    const { data, error } = await supabase.from('products').delete().in('id', chosen.map((p) => p.id)).select('id')
    setBulkBusy(false)
    if (error) return setToast('Could not delete: ' + error.message)
    if (!data?.length) return setToast('Could not delete: no permission (check the products table policies in Supabase).')
    await reload()
    setSelected(new Set())
    setToast(`${data.length} product${data.length === 1 ? '' : 's'} deleted.`)
  }

  // Sets the condition of every selected product (stored as the 'brand-new' tag).
  async function setConditionSelected(brandNew) {
    const toChange = chosen.filter((p) => p.tags.includes(BRAND_NEW_TAG) !== brandNew)
    const label = brandNew ? 'Brand New' : 'Pre-Owned'
    if (!toChange.length) return setToast(`All selected products are already ${label}.`)
    setBulkBusy(true)
    const results = await Promise.all(toChange.map((p) => {
      const tags = brandNew ? [...p.tags, BRAND_NEW_TAG] : p.tags.filter((t) => t !== BRAND_NEW_TAG)
      return supabase.from('products').update({ tags }).eq('id', p.id).select('id')
    }))
    setBulkBusy(false)
    const failed = results.find((r) => r.error)
    const done = results.filter((r) => r.data?.length).length
    await reload()
    if (failed) return setToast('Could not update: ' + failed.error.message)
    if (!done) return setToast('Could not update: no permission (check the products table policies in Supabase).')
    setSelected(new Set())
    setToast(`${done} product${done === 1 ? '' : 's'} marked ${label}.`)
  }

  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"?\n\nIt will be removed from the website. This cannot be undone.`)) return
    const { data, error } = await supabase.from('products').delete().eq('id', p.id).select('id')
    if (error) return setToast('Could not delete: ' + error.message)
    if (!data?.length) return setToast('Could not delete: no permission (check the products table policies in Supabase).')
    await reload()
    setToast(`"${p.name}" deleted.`)
  }

  async function onSaved(message) {
    await reload()
    setView(null)
    setToast(message)
    window.scrollTo(0, 0)
  }

  // Phones: keep the open tab visible in the sideways-scrolling tab bar.
  useEffect(() => {
    document.querySelector('.adm-tabs button.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [section])

  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-top-inner">
          <div className="adm-top-left">
            <Link to="/admin" className="adm-logo" onClick={() => { setView(null); setSection(home) }}>
              Lazy Bikers <span>Admin</span>
            </Link>
            <nav className="adm-tabs">
              {canProducts && <button className={section === 'products' ? 'active' : ''} onClick={() => { setSection('products'); setView(null) }}>Products</button>}
              <button className={section === 'orders' ? 'active' : ''} onClick={() => { setSection('orders'); setView(null) }}>
                Orders {newOrders > 0 && <b>{newOrders}</b>}
              </button>
              <button className={section === 'carts' ? 'active' : ''} onClick={() => { setSection('carts'); setView(null) }}>Carts</button>
              {canAnalytics && <button className={section === 'analytics' ? 'active' : ''} onClick={() => { setSection('analytics'); setView(null) }}>Analytics</button>}
              {isOwner && (
                <>
                  <button className={section === 'gst' ? 'active' : ''} onClick={() => { setSection('gst'); setView(null) }}>GST</button>
                  <button className={section === 'team' ? 'active' : ''} onClick={() => { setSection('team'); setView(null) }}>Team</button>
                  <button className={section === 'devices' ? 'active' : ''} onClick={() => { setSection('devices'); setView(null) }}>Devices</button>
                </>
              )}
            </nav>
          </div>
          <div className="adm-top-actions">
            {me.role !== 'legacy' && <span className="adm-me" title={email}>{me.name || email} · {isOwner ? '★ Owner' : 'Staff'}</span>}
            <a href="/" target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost"><EyeIcon size={16} /> View website</a>
            <button className="adm-btn adm-btn-ghost" onClick={() => setShowPassword(true)}>Change password</button>
            <button className="adm-btn adm-btn-ghost" onClick={() => supabase.auth.signOut({ scope: 'local' })} title={email}><LogoutIcon size={16} /> Log out</button>
          </div>
        </div>
      </header>

      {me.role === 'legacy' && (
        <p className="adm-banner">Team &amp; devices are not switched on yet: run <code>supabase/team.sql</code> in Supabase → SQL Editor.</p>
      )}
      <main className="adm-main">
        {section === 'gst' && isOwner ? (
          <Gst setToast={setToast} />
        ) : section === 'team' && isOwner ? (
          <Team me={me} setToast={setToast} onMeChanged={() => { setSection('orders'); onMeChanged() }} />
        ) : section === 'devices' && isOwner ? (
          <Devices setToast={setToast} />
        ) : section === 'analytics' && canAnalytics ? (
          <Analytics />
        ) : section === 'carts' ? (
          <Carts setToast={setToast} />
        ) : section === 'orders' || !canProducts ? (
          <Orders setToast={setToast} onCountNew={setNewOrders} />
        ) : view?.import ? (
          <ImportExcel products={products} condition={view.import} onCancel={() => setView(null)} onDone={onSaved} />
        ) : view ? (
          <ProductForm product={view.product} condition={view.condition} products={products} onCancel={() => setView(null)} onSaved={onSaved} />
        ) : (
          <>
            <div className="adm-head">
              <div>
                <h1>Products</h1>
                <p className="adm-muted">Signed in as {email}</p>
              </div>
              <div className="adm-head-actions">
                <ImportMenu onPick={(condition) => setView({ import: condition })} />
                <button className="adm-btn adm-btn-accent" onClick={() => setView({ product: null, condition: 'new' })}><PlusIcon size={17} /> Add Brand New</button>
                <button className="adm-btn adm-btn-accent" onClick={() => setView({ product: null, condition: 'used' })}><PlusIcon size={17} /> Add Pre-Owned</button>
              </div>
            </div>

            {loadError && <p className="adm-error">Could not load products from the database: {loadError}</p>}

            <div className="adm-stats adm-stats-5">
              <Stat label="Total products" value={stats.total} />
              <Stat label="Bicycles" value={stats.bikes} />
              <Stat label="On sale" value={stats.sale} />
              <Stat label="Low stock (1–5)" value={stats.low} />
              <Stat label="Sold out" value={stats.soldOut} />
            </div>

            <div className="adm-card adm-table-card">
              <div className="adm-toolbar">
                <div className="adm-search">
                  <SearchIcon size={16} />
                  <input placeholder="Search by name, brand or type" value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>
                <select value={cat} onChange={(e) => setCat(e.target.value)}>
                  <option value="">All categories</option>
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
                <select value={cond} onChange={(e) => setCond(e.target.value)} aria-label="Condition">
                  <option value="">New &amp; pre-owned</option>
                  <option value="new">Brand new only</option>
                  <option value="used">Pre-owned only</option>
                </select>
              </div>

              {chosen.length > 0 && (
                <div className="adm-bulk" role="region" aria-label="Selected products">
                  <span><strong>{chosen.length}</strong> selected</span>
                  <button className="adm-link" onClick={() => setSelected(new Set())}>Clear selection</button>
                  <button className="adm-btn adm-btn-light" onClick={() => setConditionSelected(true)} disabled={bulkBusy}>Mark Brand New</button>
                  <button className="adm-btn adm-btn-light" onClick={() => setConditionSelected(false)} disabled={bulkBusy}>Mark Pre-Owned</button>
                  <button className="adm-btn adm-btn-danger" onClick={removeSelected} disabled={bulkBusy}>
                    <TrashIcon size={15} /> {bulkBusy ? 'Deleting…' : `Delete ${chosen.length} selected`}
                  </button>
                </div>
              )}

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th className="adm-col-check">
                        <input type="checkbox" checked={allVisibleChosen} onChange={toggleAllVisible}
                          aria-label="Select all products shown" title="Select all products shown" />
                      </th>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Discount</th>
                      <th>Stock</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((p) => {
                      const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0
                      return (
                        <tr key={p.id} className={selected.has(p.id) ? 'adm-row-selected' : ''}>
                          <td className="adm-col-check">
                            <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} />
                          </td>
                          <td>
                            <div className="adm-prod">
                              {p.images[0] ? <img src={p.images[0]} alt="" /> : <span className="adm-noimg" />}
                              <div>
                                <strong>{p.name}</strong>
                                <span className="adm-muted">{p.brand} · {p.type}</span>
                                <span className="adm-tags">
                                  <em>{conditionLabel(p)}</em>
                                  {p.tags.filter((t) => t !== BRAND_NEW_TAG).map((t) => <em key={t}>{t}</em>)}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>{CATEGORIES.find((c) => c.slug === p.category)?.name || p.category}</td>
                          <td>
                            <strong>{formatPrice(p.price)}</strong>
                            {off > 0 && <s className="adm-muted"> {formatPrice(p.mrp)}</s>}
                          </td>
                          <td>{off > 0 ? <span className="adm-pill adm-pill-sale">{off}% off</span> : <span className="adm-muted">—</span>}</td>
                          <td>{p.stock == null ? <span className="adm-muted">—</span> : p.stock <= 0 ? <span className="adm-status-pill is-alert">Sold out</span> : p.stock}</td>
                          <td>
                            <div className="adm-row-actions">
                              <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="adm-icon-btn" title="View on website"><EyeIcon size={16} /></a>
                              <button className="adm-icon-btn" title="Edit" onClick={() => setView({ product: p })}><EditIcon size={16} /></button>
                              <button className="adm-icon-btn adm-danger" title="Delete" onClick={() => remove(p)}><TrashIcon size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {list.length === 0 && <p className="adm-empty">No products match your search.</p>}
              </div>
            </div>
          </>
        )}
      </main>

      {showPassword && <PasswordDialog onClose={() => setShowPassword(false)} onDone={(m) => { setShowPassword(false); setToast(m) }} />}
      {toast && <div className="adm-toast" role="status">{toast}</div>}
    </div>
  )
}

// "Import from Excel" opens a small menu: import Brand New or Pre-Owned listings.
function ImportMenu({ onPick }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (condition) => { setOpen(false); onPick(condition) }

  return (
    <div className="adm-menu-wrap" ref={ref}>
      <button type="button" className="adm-btn adm-btn-ghost" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <UploadIcon size={16} /> Import from Excel <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="adm-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => pick('new')}>
            <strong>Import Brand New listings</strong>
            <small>Every product in the file is added as Brand New</small>
          </button>
          <button type="button" role="menuitem" onClick={() => pick('used')}>
            <strong>Import Pre-Owned listings</strong>
            <small>Every product in the file is added as Pre-Owned</small>
          </button>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="adm-card adm-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

/* ---------------- Change password ---------------- */

function PasswordDialog({ onClose, onDone }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (pw.length < 6) return setError('Password must be at least 6 characters.')
    if (pw !== pw2) return setError('The two passwords do not match.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setError(error.message)
    onDone('Password changed. Use the new password next time you log in.')
  }

  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-card adm-modal" onSubmit={submit}>
        <div className="adm-modal-head">
          <h2>Change password</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>
        <label className="adm-field">
          <span>New password</span>
          <PasswordInput value={pw} onChange={setPw} autoComplete="new-password" autoFocus />
        </label>
        <label className="adm-field">
          <span>Type it again</span>
          <PasswordInput value={pw2} onChange={setPw2} autoComplete="new-password" />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn adm-btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        </div>
      </form>
    </div>
  )
}
