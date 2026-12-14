import { useEffect } from 'react'

// Adds `is-visible` to every `.reveal` / `.reveal-stagger` element the first
// time it scrolls into view. Elements added later (new pages, filtered
// products) are picked up automatically via a MutationObserver.
//
// Content is only hidden once this hook has run (it adds `reveal-ready` to
// <html>), so the page still shows everything if JavaScript fails.
export default function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!('IntersectionObserver' in window)) return

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        })
      },
      // threshold 0: reveal as soon as any part is on screen. A percentage
      // threshold never fires for very tall elements (a 33-product grid is
      // several screens high), which left the shop grid blank until scrolled.
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    )

    const scan = () =>
      document
        .querySelectorAll('.reveal:not(.is-visible), .reveal-stagger:not(.is-visible)')
        .forEach((el) => io.observe(el))

    document.documentElement.classList.add('reveal-ready')
    scan()

    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      document.documentElement.classList.remove('reveal-ready')
    }
  }, [])
}
