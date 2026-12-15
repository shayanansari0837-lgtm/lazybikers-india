import { useEffect } from 'react'

const SITE = 'Lazy Bikers India'
export const DEFAULT_TITLE = 'Lazy Bikers India — Bicycles, Parts & Accessories'

// Sets the browser tab title for a page (also what Google Analytics reports).
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : DEFAULT_TITLE
  }, [title])
}
