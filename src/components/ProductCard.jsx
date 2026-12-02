import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { averageRating, cutoutFor, formatPrice } from '../data/products'
import StarRating from './StarRating'

// variant="blend": no frame; shows the background-removed cutout, and the
// real photo when hovered. Other cards swap to the second photo on hover.
export default function ProductCard({ product, variant }) {
  const { addItem } = useCart()
  const blend = variant === 'blend'
  const cutout = blend ? cutoutFor(product) : null
  // [default image, hover image]
  const [mainImg, hoverImg] = cutout ? [cutout, product.images[0]] : [product.images[0], product.images[1]]
  const rating = averageRating(product.reviews)
  const off = Math.round((1 - product.price / product.mrp) * 100)
  const badge = product.tags.includes('bestseller') ? 'Best Seller' : product.tags.includes('new') ? 'New' : null

  return (
    <article className={'pcard' + (blend ? ' pcard-blend' : '') + (cutout ? ' has-cutout' : '')}>
      <Link to={`/product/${product.slug}`} className="pcard-media">
        {badge && <span className="pcard-badge">{badge}</span>}
        {off > 0 && <span className="pcard-off">-{off}%</span>}
        <img className={cutout ? 'pcard-cut' : ''} src={mainImg} alt={product.name} loading="lazy" />
        {hoverImg && <img className="pcard-alt" src={hoverImg} alt="" loading="lazy" />}
      </Link>

      <div className="pcard-body">
        <p className="pcard-brand">{product.brand}</p>
        <Link to={`/product/${product.slug}`} className="pcard-title">{product.name}</Link>

        <div className="pcard-rating">
          {product.reviews.length > 0 ? (
            <>
              <StarRating value={rating} size={12} />
              <span>({product.reviews.length})</span>
            </>
          ) : (
            <span className="muted">No reviews yet</span>
          )}
        </div>

        <div className="pcard-price">
          <strong>{formatPrice(product.price)}</strong>
          {off > 0 && <s>{formatPrice(product.mrp)}</s>}
        </div>

        {product.variant ? (
          <Link to={`/product/${product.slug}`} className="pcard-btn">Choose options</Link>
        ) : (
          <button type="button" className="pcard-btn" onClick={() => addItem(product)}>Add to cart</button>
        )}
      </div>
    </article>
  )
}
