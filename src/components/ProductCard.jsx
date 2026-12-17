import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { averageRating, conditionLabel, cutoutFor, formatPrice, isBrandNew, isSoldOut } from '../data/products'
import StarRating from './StarRating'

// Cards show the background-free photo (product.cutout) when there is one, and
// swap to a real photo on hover: the 2nd photo, or the 1st if there is only one.
// variant="blend": frameless card used in the home page rows.
export default function ProductCard({ product, variant }) {
  const { addItem } = useCart()
  const blend = variant === 'blend'
  const cutout = cutoutFor(product)
  const photo = product.images[0]
  // [default image, hover image]
  const [mainImg, hoverImg] = cutout ? [cutout, product.images[1] || photo] : [photo, product.images[1]]
  const rating = averageRating(product.reviews)
  const off = Math.round((1 - product.price / product.mrp) * 100)
  const soldOut = isSoldOut(product)
  const badge = soldOut ? 'Sold out' : product.tags.includes('bestseller') ? 'Best Seller' : product.tags.includes('new') ? 'New' : null

  return (
    <article className={'pcard' + (blend ? ' pcard-blend' : '') + (cutout ? ' has-cutout' : '') + (soldOut ? ' is-sold' : '')}>
      <Link to={`/product/${product.slug}`} className="pcard-media">
        {badge && <span className={'pcard-badge' + (soldOut ? ' is-sold' : '')}>{badge}</span>}
        {off > 0 && <span className="pcard-off">-{off}%</span>}
        <img className={cutout ? 'pcard-cut' : ''} src={mainImg} alt={product.name} loading="lazy" />
        {hoverImg && <img className="pcard-alt" src={hoverImg} alt="" loading="lazy" />}
      </Link>

      <div className="pcard-body">
        <p className="pcard-brand">
          <span>{product.brand}</span>
          <span className={'pcard-cond' + (isBrandNew(product) ? ' is-new' : '')}>{conditionLabel(product)}</span>
        </p>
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

        {soldOut ? (
          <span className="pcard-btn is-sold" aria-disabled="true">Sold out</span>
        ) : product.variant ? (
          <Link to={`/product/${product.slug}`} className="pcard-btn">Choose options</Link>
        ) : (
          <button type="button" className="pcard-btn" onClick={() => addItem(product)}>Add to cart</button>
        )}
      </div>
    </article>
  )
}
