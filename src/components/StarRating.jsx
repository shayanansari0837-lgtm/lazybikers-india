export default function StarRating({ value, size = 14 }) {
  const pct = Math.max(0, Math.min(5, value)) / 5 * 100
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      <span className="stars-empty">★★★★★</span>
      <span className="stars-fill" style={{ width: pct + '%' }}>★★★★★</span>
    </span>
  )
}
