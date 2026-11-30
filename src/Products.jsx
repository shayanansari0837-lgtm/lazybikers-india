import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import ProductCard from './components/ProductCard'
import { BRANDS, CATEGORIES, averageRating, getCategory, products } from './data/products'
import './Products.css'

// Special collections that aren't a category.
const SPECIAL = {
  'best-sellers': { name: 'Best Sellers', filter: (p) => p.tags.includes('bestseller') },
  'new-arrivals': { name: 'New Arrivals', filter: (p) => p.tags.includes('new') },
  sale: { name: 'Sale', filter: (p) => p.mrp > p.price },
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
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState('featured')

  const search = params.get('q') || ''
  const brand = params.get('brand') || ''

  const category = slug ? getCategory(slug) : null
  const special = slug ? SPECIAL[slug] : null
  const title = category?.name || special?.name || 'Shop All'

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const filtered = products
    .filter((p) => (category ? p.category === category.slug : true))
    .filter((p) => (special ? special.filter(p) : true))
    .filter((p) => (brand ? p.brand.toUpperCase() === brand.toUpperCase() : true))
    .filter((p) => {
      const q = search.toLowerCase()
      return !q || p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
    })
    .sort(SORTS[sort].fn)

  return (
    <section className="products-section">
      <nav className="breadcrumb">
        <Link to="/">Home</Link> / <span>{title}</span>
      </nav>

      <div className="products-heading reveal">
        <p>DISCOVER OUR COLLECTION</p>
        <h2>{title.toUpperCase()}</h2>
        {category && <span>{category.blurb}</span>}
      </div>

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
        <input type="text" placeholder="Search products..." value={search} onChange={(e) => setParam('q', e.target.value)} />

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

      <p className="result-count">{filtered.length} product{filtered.length === 1 ? '' : 's'}</p>

      <div className="shop-product-grid reveal-stagger">
        {filtered.map((product) => <ProductCard key={product.id} product={product} />)}
        {filtered.length === 0 && <p className="no-products">No products found. Try another search or filter.</p>}
      </div>
    </section>
  )
}

export default Products
