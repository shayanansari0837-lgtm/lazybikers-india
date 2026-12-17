import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import ProductCard from './components/ProductCard'
import { SearchIcon } from './components/Icons'
import { BRANDS, CATEGORIES, SPORTS_BANNER, averageRating, getCategory, isBrandNew, soldOutLast } from './data/products'
import { useProducts } from './context/ProductsContext'
import usePageTitle from './hooks/usePageTitle'
import { trackSearch } from './lib/analytics'
import './Products.css'

// Special collections that aren't a category.
const SPECIAL = {
  'brand-new': { name: 'Brand New', filter: isBrandNew },
  'pre-owned': { name: 'Pre-Owned', filter: (p) => !isBrandNew(p) },
  'sports-cycles': { name: 'Sports Cycles', filter: (p) => p.tags.includes('sport') },
  'best-sellers': { name: 'Best Sellers', filter: (p) => p.tags.includes('bestseller') },
  'new-arrivals': { name: 'New Arrivals', filter: (p) => p.tags.includes('new') },
  sale: { name: 'Sale', filter: (p) => p.mrp > p.price },
}

// Banner photo + copy for each collection page.
const photo = (id) => `https://images.unsplash.com/photo-${id}?w=1800`
const BANNERS = {
  all: { eyebrow: 'The full range', image: photo('1532298229144-0ec0c57515c7'), text: 'Bicycles, components, accessories and apparel from the brands riders trust.' },
  bicycles: { eyebrow: 'Find your ride', image: photo('1485965120184-e220f721d03e'), text: 'Road, mountain and hybrid bikes, sized and set up for Indian roads.' },
  'cycle-parts': { eyebrow: 'Upgrade & repair', image: photo('1511994298241-608e28f14fde'), text: 'Genuine wheels, drivetrain and brake components to keep you rolling.' },
  accessories: { eyebrow: 'Complete your setup', image: photo('1507035895480-2b3156c31fc8'), text: 'Helmets, lights, locks and the essentials for every ride.' },
  apparel: { eyebrow: 'Ride in comfort', image: photo('1576435728678-68d0fbf94e91'), text: 'Jerseys, shorts and gloves built for long days in the saddle.' },
  'brand-new': { eyebrow: 'Fresh • Unused • Boxed', image: photo('1507035895480-2b3156c31fc8'), text: 'Brand new bikes, parts and gear, never used, straight to you.' },
  'pre-owned': { eyebrow: 'Inspected • Serviced • Ready to ride', image: photo('1485965120184-e220f721d03e'), text: 'Well-kept second-hand bikes and gear, checked and set up in our workshop.' },
  'sports-cycles': { eyebrow: 'Race • Tri • BMX • Fat', image: SPORTS_BANNER, text: 'Performance bikes for racing, triathlon, the skatepark and beyond.' },
  sale: { eyebrow: 'Limited-time offers', image: photo('1571068316344-75bc76f77890'), text: 'Our biggest savings on bikes, parts and gear, while stock lasts.' },
  'best-sellers': { eyebrow: 'Most loved by riders', image: photo('1485965120184-e220f721d03e'), text: 'The bikes and gear our customers come back for.' },
  'new-arrivals': { eyebrow: 'Just landed', image: photo('1532298229144-0ec0c57515c7'), text: 'The latest additions to the Lazy Bikers range.' },
}

const SORTS = {
  featured: { label: 'Featured', fn: () => 0 },
  'price-asc': { label: 'Price: Low to High', fn: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: High to Low', fn: (a, b) => b.price - a.price },
  rating: { label: 'Top Rated', fn: (a, b) => averageRating(b.reviews) - averageRating(a.reviews) },
  discount: { label: 'Biggest Discount', fn: (a, b) => b.mrp - b.price - (a.mrp - a.price) },
}

function Products() {
  const { slug } = useParams()
  const { products } = useProducts()
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState('featured')

  const search = params.get('q') || ''
  const brand = params.get('brand') || ''

  const category = slug ? getCategory(slug) : null
  const special = slug ? SPECIAL[slug] : null
  const title = category?.name || special?.name || 'Shop All'
  usePageTitle(title)
  const banner = BANNERS[slug] || BANNERS.all
  const total = products.filter((p) => (category ? p.category === category.slug : special ? special.filter(p) : true)).length

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const filtered = soldOutLast(products
    .filter((p) => (category ? p.category === category.slug : true))
    .filter((p) => (special ? special.filter(p) : true))
    .filter((p) => (brand ? p.brand.toUpperCase() === brand.toUpperCase() : true))
    .filter((p) => {
      const q = search.toLowerCase()
      return !q || p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
    })
    .sort(SORTS[sort].fn))

  // Analytics: record a search once the customer stops typing for 1.5 seconds.
  const found = filtered.length
  useEffect(() => {
    if (search.trim().length < 2) return
    const t = setTimeout(() => trackSearch(search, found), 1500)
    return () => clearTimeout(t)
  }, [search, found])

  return (
    <>
    <header
      className={'collection-hero' + (slug === 'sale' ? ' is-sale' : '')}
      style={{ '--hero-img': `url("${banner.image}")` }}
    >
      <div className="collection-hero-inner">
        <nav className="breadcrumb">
          <Link to="/">Home</Link> / <span>{title}</span>
        </nav>
        <p className="collection-eyebrow">{banner.eyebrow}</p>
        <h1>{title}</h1>
        <p className="collection-text">{banner.text}</p>
        <span className="collection-count">{total} product{total === 1 ? '' : 's'}</span>
      </div>
    </header>

    <section className="products-section">

      <div className="category-filters">
        <Link to="/shop" className={!slug ? 'active' : ''}>All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to={`/collections/${c.slug}`} className={slug === c.slug ? 'active' : ''}>{c.name}</Link>
        ))}
        {Object.entries(SPECIAL).map(([s, c]) => (
          <Link key={s} to={`/collections/${s}`} className={slug === s ? 'active' : ''}>{c.name}</Link>
        ))}
      </div>

      <div className="shopping-top">
        <label className="shop-search">
          <SearchIcon size={18} />
          <input type="text" placeholder={`Search ${title.toLowerCase()}…`} value={search} onChange={(e) => setParam('q', e.target.value)} />
        </label>

        <div className="shop-controls">
          <select value={brand} onChange={(e) => setParam('brand', e.target.value)} aria-label="Brand">
            <option value="">All Brands</option>
            {BRANDS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
            {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <p className="result-count">
        Showing {filtered.length} of {total} product{total === 1 ? '' : 's'}
        {brand && <> · {brand} <button className="link-btn" onClick={() => setParam('brand', '')}>Clear</button></>}
      </p>

      <div className="shop-product-grid reveal-stagger">
        {filtered.map((product) => <ProductCard key={product.id} product={product} />)}
        {filtered.length === 0 && (
          <div className="no-products">
            {total === 0 ? (
              <>
                <h3>Nothing here yet</h3>
                <p>New stock is on its way. Check back soon, or ask us on WhatsApp.</p>
              </>
            ) : (
              <>
                <h3>No products found</h3>
                <p>Try a different search, or clear the brand filter.</p>
              </>
            )}
            <Link to="/shop" className="btn-outline">View all products</Link>
          </div>
        )}
      </div>
    </section>
    </>
  )
}

export default Products
