import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'
import ProductCard from './ProductCard'

// Horizontal product carousel with prev/next arrows, a progress bar,
// and native swipe/scroll on touch devices.
export default function ProductSlider({ products, variant = 'blend' }) {
  const trackRef = useRef(null)
  const [state, setState] = useState({ atStart: true, atEnd: false, progress: 0, visible: 1 })

  const update = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setState({
      atStart: el.scrollLeft <= 2,
      atEnd: el.scrollLeft >= max - 2,
      progress: max > 0 ? el.scrollLeft / max : 1,
      visible: el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1,
    })
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [update, products])

  // Move by one "page" of fully visible cards.
  function scroll(dir) {
    const el = trackRef.current
    if (!el) return
    const card = el.firstElementChild
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const step = card ? card.offsetWidth + gap : el.clientWidth
    const perPage = Math.max(1, Math.floor((el.clientWidth + gap) / step))
    el.scrollBy({ left: dir * step * perPage, behavior: 'smooth' })
  }

  const scrollable = !(state.atStart && state.atEnd)
  const thumb = Math.min(1, state.visible)

  return (
    <div className="pslider">
      {scrollable && (
        <>
          <button className="pslider-btn prev" onClick={() => scroll(-1)} disabled={state.atStart} aria-label="Previous products">
            <ChevronLeftIcon />
          </button>
          <button className="pslider-btn next" onClick={() => scroll(1)} disabled={state.atEnd} aria-label="Next products">
            <ChevronRightIcon />
          </button>
        </>
      )}

      <div className="prow-track pslider-track" ref={trackRef}>
        {products.map((p) => <ProductCard key={p.id} product={p} variant={variant} />)}
      </div>

      {scrollable && (
        <div className="pslider-progress" aria-hidden="true">
          <span style={{ width: `${thumb * 100}%`, left: `${state.progress * (1 - thumb) * 100}%` }} />
        </div>
      )}
    </div>
  )
}
