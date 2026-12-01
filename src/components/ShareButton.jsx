import { useEffect, useRef, useState } from 'react'
import { ChatIcon, CheckIcon, CloseIcon, LinkIcon, MailIcon, MoreIcon, PlaneIcon, ShareIcon } from './Icons'

// "Share" button for a product.
// Phones/tablets: opens the device's own share sheet (WhatsApp, Instagram, Messages…).
// Desktop (or browsers without it): shows a menu of popular apps + copy link.
export default function ShareButton({ title, text, url }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const wrapRef = useRef(null)

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

  // Close the menu on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function nativeShare() {
    try {
      await navigator.share({ title, text, url })
      setOpen(false)
    } catch {
      /* user cancelled the share sheet */
    }
  }

  function onShareClick() {
    if (canNativeShare && isTouch) nativeShare()
    else setOpen((v) => !v)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // Fallback for browsers without clipboard access
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const u = encodeURIComponent(url)
  const t = encodeURIComponent(text)
  const links = [
    { name: 'WhatsApp', cls: 'whatsapp', icon: <ChatIcon size={18} />, href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
    { name: 'Facebook', cls: 'facebook', icon: <span className="share-glyph">f</span>, href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'X', cls: 'x', icon: <span className="share-glyph">𝕏</span>, href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { name: 'Telegram', cls: 'telegram', icon: <PlaneIcon size={17} />, href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: 'Email', cls: 'email', icon: <MailIcon size={17} />, href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}` },
  ]

  return (
    <div className="share" ref={wrapRef}>
      <button className="share-btn" onClick={onShareClick} aria-haspopup="menu" aria-expanded={open}>
        <ShareIcon size={17} /> Share
      </button>

      {open && (
        <div className="share-menu" role="menu">
          <div className="share-menu-head">
            <strong>Share this product</strong>
            <button className="icon-btn share-close" onClick={() => setOpen(false)} aria-label="Close"><CloseIcon size={16} /></button>
          </div>

          <div className="share-apps">
            {links.map((l) => (
              <a
                key={l.name}
                href={l.href}
                target={l.cls === 'email' ? undefined : '_blank'}
                rel="noopener noreferrer"
                className="share-app"
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <span className={'share-circle ' + l.cls}>{l.icon}</span>
                {l.name}
              </a>
            ))}
            {canNativeShare && (
              <button className="share-app" role="menuitem" onClick={nativeShare}>
                <span className="share-circle more"><MoreIcon size={18} /></span>
                More
              </button>
            )}
          </div>

          <div className="share-copy">
            <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Product link" />
            <button onClick={copyLink} className={copied ? 'copied' : ''}>
              {copied ? <><CheckIcon size={15} /> Copied</> : <><LinkIcon size={15} /> Copy</>}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
