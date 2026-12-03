import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons'
import './ProductGallery.css'

const SWIPE = 40 // px a finger must move sideways to change photo

// Tracks a horizontal swipe; calls onSwipe(-1 | 1). Ignores mostly-vertical moves (page scroll).
function useSwipe(onSwipe) {
  const start = useRef(null)
  return {
    onTouchStart: (e) => {
      const t = e.touches[0]
      start.current = { x: t.clientX, y: t.clientY }
    },
    onTouchEnd: (e) => {
      if (!start.current || e.touches.length) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.current.x
      const dy = t.clientY - start.current.y
      start.current = null
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) onSwipe(dx < 0 ? 1 : -1)
    },
  }
}

// Product page photos: big photo with arrows, swipe, hover zoom, thumbnails and a full-screen view.
export default function ProductGallery({ images, name, badge }) {
  const [idx, setIdx] = useState(0)
  const [full, setFull] = useState(false)
  const many = images.length > 1
  const count = images.length
  const go = useCallback((step) => setIdx((i) => (i + step + count) % count), [count])
  const swipe = useSwipe(go)
  const thumbs = useRef(null)

  // Keep the selected thumbnail in view when the row scrolls.
  useEffect(() => {
    thumbs.current?.children[idx]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [idx])

  // Hover zoom (mouse only): the photo enlarges and follows the cursor.
  function zoomMove(e) {
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--zx', ((e.clientX - box.left) / box.width) * 100 + '%')
    e.currentTarget.style.setProperty('--zy', ((e.clientY - box.top) / box.height) * 100 + '%')
  }

  return (
    <div className="pdp-gallery">
      <div className="pdp-image gal-main" {...swipe}>
        {badge}
        <button type="button" className="gal-zoom" onClick={() => setFull(true)} onMouseMove={zoomMove}
          aria-label="View photo full screen">
          <img src={images[idx]} alt={name} draggable="false" />
        </button>
        {many && (
          <>
            <button type="button" className="gal-arrow gal-prev" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeftIcon size={20} /></button>
            <button type="button" className="gal-arrow gal-next" onClick={() => go(1)} aria-label="Next photo"><ChevronRightIcon size={20} /></button>
            <span className="gal-count">{idx + 1} / {images.length}</span>
          </>
        )}
      </div>

      {many && (
        <div className="pdp-thumbs" ref={thumbs}>
          {images.map((src, i) => (
            <button key={i} type="button" className={i === idx ? 'active' : ''} onClick={() => setIdx(i)} aria-label={`Image ${i + 1}`}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}

      {full && <Lightbox images={images} name={name} idx={idx} go={go} onClose={() => setFull(false)} />}
    </div>
  )
}

// Full-screen photo viewer: arrows, keyboard, swipe, and click/tap to zoom in.
function Lightbox({ images, name, idx, go, onClose }) {
  const [zoom, setZoom] = useState(null) // null or { x, y } in % of the photo
  const many = images.length > 1
  const swipe = useSwipe((step) => { if (!zoom) go(step) })

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (many && e.key === 'ArrowLeft') { setZoom(null); go(-1) }
      else if (many && e.key === 'ArrowRight') { setZoom(null); go(1) }
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [go, many, onClose])

  const point = (e, box) => {
    const p = e.touches?.[0] || e
    return {
      x: Math.min(100, Math.max(0, ((p.clientX - box.left) / box.width) * 100)),
      y: Math.min(100, Math.max(0, ((p.clientY - box.top) / box.height) * 100)),
    }
  }

  function toggle(e) {
    e.stopPropagation()
    setZoom(zoom ? null : point(e, e.currentTarget.getBoundingClientRect()))
  }
  function pan(e) {
    if (zoom) setZoom(point(e, e.currentTarget.getBoundingClientRect()))
  }
  const step = (s) => (e) => { e.stopPropagation(); setZoom(null); go(s) }

  return (
    <div className="gal-full" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <button type="button" className="gal-close" onClick={onClose} aria-label="Close"><CloseIcon size={22} /></button>

      <div className="gal-full-stage" {...swipe}>
        <img
          src={images[idx]} alt={name} draggable="false"
          className={zoom ? 'zoomed' : ''}
          style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          onClick={toggle} onMouseMove={pan} onTouchMove={pan}
        />
      </div>

      {many && (
        <>
          <button type="button" className="gal-arrow gal-prev" onClick={step(-1)} aria-label="Previous photo"><ChevronLeftIcon size={24} /></button>
          <button type="button" className="gal-arrow gal-next" onClick={step(1)} aria-label="Next photo"><ChevronRightIcon size={24} /></button>
        </>
      )}
      <p className="gal-full-hint">
        {many && <>{idx + 1} / {images.length} · </>}
        {zoom ? 'Tap the photo to zoom out' : 'Tap the photo to zoom in'}
      </p>
    </div>
  )
}
