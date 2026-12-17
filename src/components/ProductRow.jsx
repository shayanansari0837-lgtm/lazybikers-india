import { Link } from 'react-router-dom'
import ProductCard from './ProductCard'
import { soldOutLast } from '../data/products'
import { ArrowIcon } from './Icons'

// A titled horizontal row of products with a "View all" link.
export default function ProductRow({ eyebrow, title, products, viewAll, tone }) {
  if (!products.length) return null
  return (
    <section className={'prow' + (tone === 'grey' ? ' prow-grey' : '')}>
      <div className="prow-head reveal">
        <div>
          {eyebrow && <p className="eyebrow-dark">{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        {viewAll && <Link to={viewAll} className="view-all">View all <ArrowIcon /></Link>}
      </div>
      <div className="prow-track reveal-stagger">
        {soldOutLast(products).map((p) => (
          <ProductCard key={p.id} product={p} variant="blend" />
        ))}
      </div>
    </section>
  )
}
