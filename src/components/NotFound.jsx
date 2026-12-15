import { Link } from 'react-router-dom'
import usePageTitle from '../hooks/usePageTitle'

export default function NotFound({ title = 'Page not found', message = "The page you're looking for doesn't exist or has moved." }) {
  usePageTitle(title)
  return (
    <section className="not-found">
      <p className="eyebrow-dark">404</p>
      <h2>{title}</h2>
      <p>{message}</p>
      <div className="not-found-actions">
        <Link to="/shop" className="btn-dark">Browse the shop</Link>
        <Link to="/" className="btn-outline">Go to home</Link>
      </div>
    </section>
  )
}
