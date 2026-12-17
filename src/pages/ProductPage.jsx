import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import NotFound from '../components/NotFound'
import ProductGallery from '../components/ProductGallery'
import ProductSlider from '../components/ProductSlider'
import ShareButton from '../components/ShareButton'
import StarRating from '../components/StarRating'
import { ArrowIcon, ReturnIcon, ShieldIcon, TruckIcon } from '../components/Icons'
import { useCart } from '../context/CartContext'
import { gaViewItem } from '../lib/analytics'
import { useProducts } from '../context/ProductsContext'
import { POLICY } from '../data/business'
import { averageRating, conditionLabel, formatPrice, getCategory, getProduct, isBrandNew, isSoldOut, similarProducts } from '../data/products'
import usePageTitle from '../hooks/usePageTitle'
import './ProductPage.css'

// Reviews written by visitors are kept in the browser until a backend exists.
const reviewKey = (slug) => 'lb-reviews-' + slug
function loadUserReviews(slug) {
  try {
    return JSON.parse(localStorage.getItem(reviewKey(slug))) || []
  } catch {
    return []
  }
}

export default function ProductPage() {
  const { slug } = useParams()
  const { products, loading } = useProducts()
  const product = getProduct(products, slug)

  // A newly added product isn't in the built-in list, so wait for the live list.
  if (!product && loading) return <div className="pdp-loading">Loading…</div>
  if (!product) {
    return <NotFound title="Product not found" message="This product may have been removed or the link is incorrect." />
  }
  // key resets all local state (selected image, variant, qty…) when switching products
  return <ProductView key={product.slug} product={product} products={products} />
}

function ProductView({ product, products }) {
  const { addItem } = useCart()
  const navigate = useNavigate()
  const [variant, setVariant] = useState(product.variant ? product.variant.options[0] : null)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('description')
  const [userReviews, setUserReviews] = useState(() => loadUserReviews(product.slug))

  usePageTitle(product.name)

  // Google Analytics: product viewed (once per product; this view is keyed by slug)
  useEffect(() => {
    gaViewItem(product)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(reviewKey(product.slug), JSON.stringify(userReviews))
    } catch {
      /* storage unavailable */
    }
  }, [userReviews, product.slug])

  const reviews = useMemo(() => [...userReviews, ...product.reviews], [userReviews, product.reviews])
  const rating = averageRating(reviews)
  const off = Math.round((1 - product.price / product.mrp) * 100)
  const category = getCategory(product.category) || { slug: product.category, name: 'Shop' }
  const similar = similarProducts(products, product)

  function scrollToReviews() {
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="pdp">
      <nav className="breadcrumb">
        <Link to="/">Home</Link> / <Link to={`/collections/${category.slug}`}>{category.name}</Link> / <span>{product.name}</span>
      </nav>

      {/* ---------- Main product block ---------- */}
      <section className="pdp-main reveal-stagger">
        <ProductGallery images={product.images} name={product.name}
          badge={off > 0 && <span className="pcard-off">-{off}%</span>} />

        <div className="pdp-info">
          <p className="pcard-brand">
            {product.brand} · {product.type}
            <Link to={isBrandNew(product) ? '/collections/brand-new' : '/collections/pre-owned'}
              className={'pcard-cond' + (isBrandNew(product) ? ' is-new' : '')}>{conditionLabel(product)}</Link>
          </p>
          <h1>{product.name}</h1>

          <div className="pdp-meta">
          <button className="pdp-rating" onClick={scrollToReviews}>
            {reviews.length ? (
              <>
                <StarRating value={rating} size={15} />
                <span>{rating.toFixed(1)} ({reviews.length} review{reviews.length > 1 ? 's' : ''})</span>
              </>
            ) : (
              <span>Be the first to review</span>
            )}
          </button>
          <ShareButton
            title={`${product.name} | Lazy Bikers India`}
            text={`Check out the ${product.name} for ${formatPrice(product.price)} at Lazy Bikers India`}
            url={`${window.location.origin}/product/${product.slug}`}
          />
          </div>

          <div className="pdp-price">
            <strong>{formatPrice(product.price)}</strong>
            {off > 0 && (
              <>
                <s>{formatPrice(product.mrp)}</s>
                <span className="save">SAVE {formatPrice(product.mrp - product.price)}</span>
              </>
            )}
          </div>
          {product.offer && <p className="pdp-offer"><span>OFFER</span>{product.offer}</p>}
          {isSoldOut(product)
            ? <p className="pdp-sold">Sold out{isBrandNew(product) ? '' : '. This pre-owned piece has found a new rider.'}</p>
            : product.stock > 0 && product.stock <= 5 && <p className="pdp-stock">Only {product.stock} left in stock</p>}
          <p className="muted small">Inclusive of all taxes.</p>

          {product.variant && (
            <div className="pdp-variant">
              <p><strong>{product.variant.label}:</strong> {variant}</p>
              <div className="variant-options">
                {product.variant.options.map((o) => (
                  <button key={o} className={o === variant ? 'active' : ''} onClick={() => setVariant(o)}>{o}</button>
                ))}
              </div>
            </div>
          )}

          <div className="pdp-buy">
            <div className="qty">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => (product.stock != null ? Math.min(product.stock, q + 1) : q + 1))}
                disabled={product.stock != null && qty >= product.stock} aria-label="Increase">+</button>
            </div>
            <button className="btn-dark grow" disabled={isSoldOut(product)} onClick={() => addItem(product, variant, qty)}>{isSoldOut(product) ? 'Sold out' : 'Add to cart'}</button>
          </div>
          {!isSoldOut(product) && (
            <button className="btn-outline full" onClick={() => { addItem(product, variant, qty, { quiet: true }); navigate('/checkout') }}>Buy it now</button>
          )}
          {isSoldOut(product) && <Link to={isBrandNew(product) ? '/collections/brand-new' : '/collections/pre-owned'} className="btn-outline full">See similar {isBrandNew(product) ? 'brand new' : 'pre-owned'} products</Link>}

          <ul className="pdp-perks">
            <li><TruckIcon size={18} /> Free doorstep delivery in Mumbai</li>
            <li><ReturnIcon size={18} /> {POLICY.exchangeDays}-day exchange on bikes · {POLICY.returnDays}-day returns on parts &amp; accessories</li>
            <li><ShieldIcon size={18} /> {POLICY.assuranceDays}-day mechanical assurance · first service free</li>
          </ul>

          <ul className="pdp-features">
            {product.features.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </section>

      {/* ---------- Description / Specs tabs ---------- */}
      <section className="pdp-tabs reveal">
        <div className="tab-bar">
          <button className={tab === 'description' ? 'active' : ''} onClick={() => setTab('description')}>Description</button>
          <button className={tab === 'specs' ? 'active' : ''} onClick={() => setTab('specs')}>Specifications</button>
          <button className={tab === 'shipping' ? 'active' : ''} onClick={() => setTab('shipping')}>Shipping & returns</button>
        </div>
        <div className="tab-panel">
          {tab === 'description' && <p>{product.description}</p>}
          {tab === 'specs' && (
            <table className="spec-table">
              <tbody>
                {Object.entries(product.specs).map(([k, v]) => (
                  <tr key={k}><th>{k}</th><td>{v}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'shipping' && (
            <p>Free doorstep delivery across Mumbai — bikes arrive assembled and adjusted. Outside Mumbai we arrange transport at actual cost, confirmed on the call. Bikes can be exchanged within {POLICY.exchangeDays} days if the fit or feel is wrong; parts and accessories can be returned within {POLICY.returnDays} days. <Link to="/policies/shipping">Delivery policy</Link> · <Link to="/policies/returns">Exchange &amp; returns</Link></p>
          )}
        </div>
      </section>

      {/* ---------- Reviews ---------- */}
      <Reviews reviews={reviews} rating={rating} onAdd={(r) => setUserReviews((prev) => [r, ...prev])} />

      {/* ---------- More like this ---------- */}
      {similar.length > 0 && (
        <section className="prow prow-blend">
          <div className="prow-head reveal">
            <div>
              <p className="eyebrow-dark">MORE LIKE THIS</p>
              <h2>You may also like</h2>
            </div>
            <Link to={`/collections/${product.category}`} className="view-all">View all {category.name} <ArrowIcon /></Link>
          </div>
          <ProductSlider products={similar} />
        </section>
      )}
    </div>
  )
}

function Reviews({ reviews, rating, onAdd }) {
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState(0)
  const [form, setForm] = useState({ name: '', rating: 5, title: '', text: '' })

  const counts = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }))
  const visible = filter ? reviews.filter((r) => r.rating === filter) : reviews

  function submit(e) {
    e.preventDefault()
    onAdd({ ...form, rating: Number(form.rating), date: new Date().toISOString().slice(0, 10), verified: false })
    setForm({ name: '', rating: 5, title: '', text: '' })
    setShowForm(false)
    setFilter(0)
  }

  return (
    <section className="reviews" id="reviews">
      <h2 className="reveal">Customer reviews</h2>

      <div className="reviews-summary reveal reveal-zoom">
        <div className="reviews-score">
          <strong>{reviews.length ? rating.toFixed(1) : '–'}</strong>
          <StarRating value={rating} size={18} />
          <span className="muted small">Based on {reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
        </div>

        <div className="reviews-bars">
          {counts.map(({ s, n }) => (
            <button key={s} className={'bar-row' + (filter === s ? ' active' : '')} onClick={() => setFilter(filter === s ? 0 : s)} disabled={!n}>
              <span>{s} ★</span>
              <span className="bar"><span style={{ width: reviews.length ? (n / reviews.length) * 100 + '%' : 0 }} /></span>
              <span>{n}</span>
            </button>
          ))}
        </div>

        <button className="btn-dark" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'CANCEL' : 'WRITE A REVIEW'}
        </button>
      </div>

      {showForm && (
        <form className="review-form" onSubmit={submit}>
          <div className="form-row">
            <label>Your name
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>Rating
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
              </select>
            </label>
          </div>
          <label>Review title
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label>Your review
            <textarea required rows={4} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          </label>
          <button className="btn-dark">Submit review</button>
        </form>
      )}

      {filter > 0 && (
        <p className="muted small filter-note">
          Showing {filter}-star reviews · <button className="link-btn" onClick={() => setFilter(0)}>Show all</button>
        </p>
      )}

      <div className="review-list reveal-stagger">
        {reviews.length === 0 && <p className="muted">No reviews yet. Be the first to share your experience!</p>}
        {visible.map((r, i) => (
          <article className="review" key={r.name + r.date + i}>
            <div className="review-head">
              <div className="avatar">{r.name.charAt(0).toUpperCase()}</div>
              <div>
                <strong>{r.name}</strong>
                {r.verified && <span className="verified">✔ Verified Buyer</span>}
                <p className="muted small">{new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              </div>
            </div>
            <StarRating value={r.rating} size={13} />
            <h4>{r.title}</h4>
            <p>{r.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
