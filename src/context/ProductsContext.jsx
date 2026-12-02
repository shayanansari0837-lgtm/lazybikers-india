import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { products as fallbackProducts, normalizeProduct } from '../data/products'

const ProductsContext = createContext(null)

// Loads the live product list from Supabase. Until it arrives (or if Supabase
// is unreachable) the built-in list from data/products.js is shown.
export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(() => fallbackProducts.map(normalizeProduct))
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('products').select('*').order('id', { ascending: true })
    if (error) {
      console.error('Supabase products error:', error)
      setError(error.message)
    } else if (data) {
      setProducts(data.map(normalizeProduct))
      setError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    reload()
  }, [reload])

  return (
    <ProductsContext.Provider value={{ products, loading, error, reload }}>
      {children}
    </ProductsContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProducts() {
  const context = useContext(ProductsContext)
  if (!context) throw new Error('useProducts must be used within ProductsProvider')
  return context
}
