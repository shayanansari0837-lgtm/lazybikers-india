import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { CATEGORIES, cartStockIssues, formatPrice } from '../data/products'
import { useProducts } from '../context/ProductsContext'
import useScrollReveal from '../hooks/useScrollReveal'
import { trackPageView } from '../lib/analytics'
import { BUSINESS, POLICY } from '../data/business'
import { BagIcon, CloseIcon, MenuIcon, SearchIcon } from './Icons'
import WhatsAppButton from './WhatsAppButton'

const TRUST = [
  'FREE DOORSTEP DELIVERY IN MUMBAI',
  `${POLICY.inspectionPoints}-POINT INSPECTED BIKES`,
  `${POLICY.exchangeDays}-DAY EXCHANGE ON BIKES`,
  'EXPERT FITTING SUPPORT',
]

function AnnouncementBar() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % TRUST.length), 3500)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="announcement">
      <span className="announce-mobile">{TRUST[i]}</span>
      <span className="announce-desktop">{TRUST.join('   •   ')}</span>
    </div>
  )
}

function Header() {
  const { count, setOpen } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu and search when the route changes.
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setMenuOpen(false)
    setSearchOpen(false)
  }

  function submitSearch(e) {
    e.preventDefault()
    navigate(`/shop?q=${encodeURIComponent(q)}`)
  }

  return (
    <header className={'site-header' + (scrolled ? ' scrolled' : '')}>
      <div className="navbar">
        <button className="icon-btn menu-toggle" aria-label="Menu" onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? <CloseIcon /> : <MenuIcon />}</button>

        <Link to="/" className="logo" aria-label="Lazy Bikers India — home">
          <img src="/brand/logo.png" alt="Lazy Bikers — Pre-Owned Bikes & Accessories" className="logo-img" width="436" height="384" />
        </Link>

        <nav className={menuOpen ? 'open' : ''}>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/collections/brand-new">Brand New</NavLink>
          <NavLink to="/collections/pre-owned">Pre-Owned</NavLink>
          {CATEGORIES.map((c) => (
            <NavLink key={c.slug} to={`/collections/${c.slug}`}>{c.name}</NavLink>
          ))}
          <NavLink to="/collections/sports-cycles">Sports Cycles</NavLink>
          <NavLink to="/shop" end>Shop All</NavLink>
          <NavLink to="/collections/sale" className="nav-sale">Sale</NavLink>
        </nav>

        <div className="nav-actions">
          <button className="icon-btn" aria-label="Search" onClick={() => setSearchOpen((v) => !v)}><SearchIcon /></button>
          <button className="icon-btn cart-btn" aria-label="Shopping cart" onClick={() => setOpen(true)}>
            <BagIcon />{count > 0 && <span className="cart-badge" key={count}>{count}</span>}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form className="search-bar" onSubmit={submitSearch}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bikes, parts, accessories…" />
          <button type="submit">Search</button>
        </form>
      )}
    </header>
  )
}

// "Added to cart" message at the bottom of the screen, instead of opening the cart.
function AddedToast() {
  const { added, setAdded, setOpen, open } = useCart()
  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(null), 3500)
    return () => clearTimeout(t)
  }, [added, setAdded])
  if (!added || open) return null
  return (
    <div className={'added-toast' + (added.warn ? ' is-warn' : '')} role="status" key={added.at}>
      {added.image && <img src={added.image} alt="" />}
      <span>
        <strong>{added.warn ? 'Not added' : 'Added to cart'}</strong>
        <small>{added.name}</small>
        {added.note && <small className="added-note">{added.note}</small>}
      </span>
      <button type="button" onClick={() => { setAdded(null); setOpen(true) }}>View cart</button>
    </div>
  )
}

function CartDrawer() {
  const { items, subtotal, updateQty, open, setOpen } = useCart()
  const { products } = useProducts()
  const navigate = useNavigate()
  const issues = cartStockIssues(items, products)
  // The + button stops at the stock (all sizes of a product together).
  const canAddMore = (i) => {
    const p = products.find((x) => x.id === i.id)
    if (p?.stock == null) return true
    return items.filter((x) => x.id === i.id).reduce((n, x) => n + x.qty, 0) < p.stock
  }
  return (
    <>
      <div className={'drawer-overlay' + (open ? ' show' : '')} onClick={() => setOpen(false)} />
      <aside className={'cart-drawer' + (open ? ' open' : '')} aria-hidden={!open}>
        <div className="drawer-head">
          <h3>Your cart</h3>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close cart"><CloseIcon /></button>
        </div>

        {items.length > 0 && (
          <p className="ship-note">
            Free doorstep delivery in Mumbai
          </p>
        )}

        <div className="drawer-items">
          {items.length === 0 && <p className="muted center">Your cart is currently empty.</p>}
          {items.map((i) => (
            <div className="drawer-item" key={i.key}>
              <img src={i.image} alt={i.name} />
              <div>
                <Link to={`/product/${i.slug}`} onClick={() => setOpen(false)}>{i.name}</Link>
                {i.variant && <p className="muted small">{i.variant}</p>}
                <p className="small"><strong>{formatPrice(i.price)}</strong></p>
                {issues[i.key] && <p className="stock-warn">{issues[i.key] === 'Sold out' ? 'Sold out. Please remove it.' : `${issues[i.key]}. Please lower the quantity.`}</p>}
                <div className="qty small-qty">
                  <button onClick={() => updateQty(i.key, i.qty - 1)} aria-label="Decrease">−</button>
                  <span>{i.qty}</span>
                  <button onClick={() => updateQty(i.key, i.qty + 1)} disabled={!canAddMore(i)} aria-label="Increase">+</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="drawer-foot">
          <div className="subtotal"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
          <p className="muted small">Delivery charges calculated at checkout.</p>
          <button className="btn-dark full" disabled={!items.length} onClick={() => { setOpen(false); navigate('/checkout') }}>Proceed to checkout</button>
        </div>
      </aside>
    </>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid reveal-stagger">
        <div className="footer-about">
          <img src="/brand/logo-light.png" alt="Lazy Bikers — Pre-Owned Bikes & Accessories" className="footer-logo" width="180" height="159" loading="lazy" />
          <span>Your destination for bicycles, cycling components and accessories.</span>
        </div>

        <div>
          <h3>Shop</h3>
          <Link to="/collections/brand-new">Brand New</Link>
          <Link to="/collections/pre-owned">Pre-Owned</Link>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} to={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link to="/collections/sports-cycles">Sports Cycles</Link>
          <Link to="/collections/sale">Sale</Link>
        </div>

        <div>
          <h3>Help</h3>
          <Link to="/track-order">Track Order</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/policies/shipping">Delivery Policy</Link>
          <Link to="/policies/returns">Exchange & Returns</Link>
          <Link to="/policies/privacy">Privacy Policy</Link>
          <Link to="/policies/terms">Terms & Conditions</Link>
        </div>

        <div>
          <h3>Company</h3>
          <Link to="/about">About Us</Link>
          {BUSINESS.phone && <a href={`tel:+91${BUSINESS.phone}`}>+91 {BUSINESS.phone}</a>}
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
          <p>{BUSINESS.address || BUSINESS.city}</p>
        </div>
      </div>

      <div className="footer-bottom">© 2026 Lazy Bikers India. All Rights Reserved.</div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useScrollReveal()
  useEffect(() => {
    window.scrollTo(0, 0)
    trackPageView(pathname)
  }, [pathname])

  return (
    <div className="website">
      <AnnouncementBar />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <AddedToast />
      <WhatsAppButton />
    </div>
  )
}
