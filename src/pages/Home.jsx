import { Link } from 'react-router-dom'
import ProductRow from '../components/ProductRow'
import StarRating from '../components/StarRating'
import { ArrowIcon, ReturnIcon, ShieldIcon, ToolIcon, TruckIcon } from '../components/Icons'
import { POLICY } from '../data/business'
import { BRANDS, CATEGORIES, CONDITION_IMAGES, brandNew, byCategory, byTag, cutoutForImage, preOwned } from '../data/products'
import { useProducts } from '../context/ProductsContext'
import usePageTitle from '../hooks/usePageTitle'

// Photo + (optional) background-removed cutout. The cutout shows by default,
// the photo fades in on hover (styles: .has-cutout in App.css).
function TileImages({ src, alt }) {
  const cut = cutoutForImage(src)
  return (
    <>
      <img className={cut ? 'tile-photo' : ''} src={src} alt={alt} loading="lazy" />
      {cut && <img className="tile-cut" src={cut} alt="" loading="lazy" />}
    </>
  )
}

const TESTIMONIALS = [
  { name: 'Arjun M.', city: 'Pune', rating: 5, text: 'Got my road bike assembled and delivered within 4 days. The team even helped me pick the right frame size.' },
  { name: 'Priya K.', city: 'Bengaluru', rating: 5, text: 'Great prices on accessories and super quick support on WhatsApp. My go-to cycling store now.' },
  { name: 'Rohit S.', city: 'Mumbai', rating: 4, text: 'Genuine Shimano parts at fair prices. Packaging was excellent and the return process was easy.' },
]

export default function Home() {
  usePageTitle(null)
  const { products } = useProducts()
  const sale = [...products].sort((a, b) => b.mrp - b.price - (a.mrp - a.price)).slice(0, 4)
  const newItems = brandNew(products)
  const usedItems = preOwned(products)

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">DISCOVER YOUR NEXT RIDE</p>
          <h1>Ride beyond<br /><span>limits.</span></h1>
          <p className="hero-description">
            Explore premium bicycles, quality components and cycling accessories designed for every adventure.
          </p>
          <div className="hero-buttons">
            <Link to="/collections/bicycles" className="primary-btn">Shop bicycles <ArrowIcon /></Link>
            <Link to="/collections/cycle-parts" className="secondary-btn">Explore parts</Link>
          </div>
        </div>
        <div className="hero-label">BUILT FOR THE RIDE.<br />DESIGNED FOR YOU.</div>
      </section>

      {/* Trust strip */}
      <section className="trust-strip reveal-stagger">
        <div><TruckIcon size={26} /><strong>Free Delivery in Mumbai</strong><span>Doorstep, assembled &amp; adjusted</span></div>
        <div><ReturnIcon size={26} /><strong>{POLICY.exchangeDays}-Day Exchange</strong><span>If the fit or feel is wrong</span></div>
        <div><ShieldIcon size={26} /><strong>{POLICY.assuranceDays}-Day Assurance</strong><span>{POLICY.inspectionPoints}-point inspected bikes</span></div>
        <div><ToolIcon size={26} /><strong>Expert Support</strong><span>Sizing & assembly help</span></div>
      </section>

      {/* Shop by category */}
      <section className="categories">
        <div className="section-heading reveal">
          <p>EXPLORE OUR COLLECTION</p>
          <h2>Shop by category</h2>
        </div>
        <div className="category-grid reveal-stagger">
          {CATEGORIES.map((c) => (
            <Link
              to={`/collections/${c.slug}`}
              className={'category-card' + (cutoutForImage(c.image) ? ' has-cutout' : '')}
              key={c.slug}
            >
              <TileImages src={c.image} alt={c.name} />
              <div className="category-info">
                <h3>{c.name}</h3>
                <p>{c.blurb}</p>
                <span>Explore now <ArrowIcon size={14} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Brand new vs pre-owned */}
      <section className="promo-split condition-split reveal-stagger">
        {[
          { to: '/collections/brand-new', img: CONDITION_IMAGES.brandNew, eyebrow: 'FRESH • UNUSED', title: 'Brand New', text: 'Never ridden bikes, parts and gear.', count: newItems.length },
          { to: '/collections/pre-owned', img: CONDITION_IMAGES.preOwned, eyebrow: 'INSPECTED • SERVICED', title: 'Pre-Owned', text: `Second-hand bikes and gear, ${POLICY.inspectionPoints}-point checked in our workshop.`, count: usedItems.length },
        ].map((t) => (
          <Link key={t.to} to={t.to} className={'promo-tile' + (cutoutForImage(t.img) ? ' has-cutout' : '')}>
            <TileImages src={t.img} alt={t.title} />
            <div className="promo-text">
              <p>{t.eyebrow}</p>
              <h3>{t.title}</h3>
              <small>{t.text}</small>
              <span>{t.count > 0 ? `Shop ${t.count} product${t.count === 1 ? '' : 's'}` : 'Shop now'} <ArrowIcon size={14} /></span>
            </div>
          </Link>
        ))}
      </section>

      <ProductRow eyebrow="INSPECTED • SERVICED • READY TO RIDE" title="Pre-owned" products={usedItems} viewAll="/collections/pre-owned" tone="grey" />

      <ProductRow eyebrow="FRESH • UNUSED" title="Brand new" products={newItems} viewAll="/collections/brand-new" />

      <ProductRow eyebrow="MOST LOVED BY RIDERS" title="Best sellers" products={byTag(products, 'bestseller')} viewAll="/collections/best-sellers" />

      {/* Parts banner */}
      <section className="parts-section">
        <div className="parts-content reveal reveal-left">
          <p>UPGRADE YOUR RIDE</p>
          <h2>Performance starts with the right parts.</h2>
          <span>Discover quality bicycle components, replacement parts and upgrades for your ride.</span>
          <Link to="/collections/cycle-parts">Explore cycle parts <ArrowIcon /></Link>
        </div>
      </section>

      <ProductRow eyebrow="JUST LANDED" title="New arrivals" products={byTag(products, 'new')} viewAll="/collections/new-arrivals" tone="grey" />

      <ProductRow eyebrow="ROAD • MOUNTAIN • HYBRID" title="Bicycles" products={byCategory(products, 'bicycles')} viewAll="/collections/bicycles" />

      <ProductRow eyebrow="RACE • TRI • BMX • FAT" title="Sports cycles" products={byTag(products, 'sport')} viewAll="/collections/sports-cycles" tone="grey" />

      {/* Split promo banners */}
      <section className="promo-split reveal-stagger">
        {[
          { to: '/collections/accessories', img: CATEGORIES[2].image, eyebrow: 'COMPLETE YOUR RIDE', title: 'Accessories' },
          { to: '/collections/apparel', img: CATEGORIES[3].image, eyebrow: 'RIDE IN COMFORT', title: 'Cycling apparel' },
        ].map((t) => (
          <Link key={t.to} to={t.to} className={'promo-tile' + (cutoutForImage(t.img) ? ' has-cutout' : '')}>
            <TileImages src={t.img} alt={t.title} />
            <div className="promo-text">
              <p>{t.eyebrow}</p>
              <h3>{t.title}</h3>
              <span>Shop now <ArrowIcon size={14} /></span>
            </div>
          </Link>
        ))}
      </section>

      <ProductRow eyebrow="BIGGEST SAVINGS" title="On sale now" products={sale} viewAll="/collections/sale" tone="grey" />

      <ProductRow eyebrow="UPGRADES & SPARES" title="Cycle parts" products={byCategory(products, 'cycle-parts')} viewAll="/collections/cycle-parts" />

      {/* Brands */}
      <section className="brands-section">
        <div className="reveal">
          <p className="brand-subtitle">OUR CYCLING UNIVERSE</p>
          <h2>Explore popular brands</h2>
          <p className="brand-description">Discover some of the most recognised names in the world of cycling.</p>
        </div>
        <div className="brand-grid reveal-stagger">
          {BRANDS.map((b) => (
            <Link to={`/shop?brand=${encodeURIComponent(b.name)}`} className="brand-item" key={b.name} title={`Shop ${b.name}`}>
              <img src={b.logo} alt={b.name} loading="lazy" />
            </Link>
          ))}
        </div>
      </section>

      {/* Why choose us */}
      <section className="why-section">
        <div className="section-heading reveal">
          <p>THE LAZY BIKERS EXPERIENCE</p>
          <h2>Why choose us?</h2>
        </div>
        <div className="why-grid reveal-stagger">
          <div className="why-card"><h3>01</h3><h4>Quality products</h4><p>Bicycles and cycling products selected for your riding needs.</p></div>
          <div className="why-card"><h3>02</h3><h4>Expert support</h4><p>Get help choosing the right bicycle and components.</p></div>
          <div className="why-card"><h3>03</h3><h4>Cycling community</h4><p>Products and inspiration for your next cycling adventure.</p></div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="testimonials">
        <div className="section-heading reveal">
          <p>WHAT RIDERS SAY</p>
          <h2>Loved by cyclists across India</h2>
        </div>
        <div className="testi-grid reveal-stagger">
          {TESTIMONIALS.map((t) => (
            <figure className="testi-card" key={t.name}>
              <StarRating value={t.rating} />
              <blockquote>“{t.text}”</blockquote>
              <figcaption><strong>{t.name}</strong> · {t.city}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="newsletter reveal-stagger">
        <h2>Stay in the ride.</h2>
        <p>Get updates about new bicycles, components and cycling accessories.</p>
        <form className="newsletter-form" onSubmit={(e) => { e.preventDefault(); e.target.reset(); alert('Thanks for subscribing!') }}>
          <input type="email" required placeholder="Enter your email address" />
          <button>Subscribe</button>
        </form>
      </section>
    </>
  )
}
