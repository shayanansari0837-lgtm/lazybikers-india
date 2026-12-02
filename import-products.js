import { createClient } from '@supabase/supabase-js'
import { products } from './src/data/products.js'

process.loadEnvFile()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

async function importProducts() {
  try {
    console.log('Total products found:', products.length)

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD
      })

    if (loginError) throw loginError

    console.log('Admin login successful!')

    const productsToImport = products.map(product => ({
      ...product,
      stock: product.stock ?? 0,
      offer: product.offer ?? null
    }))

    const { data, error } = await supabase
      .from('products')
      .upsert(productsToImport, { onConflict: 'id' })
      .select('id')

    if (error) throw error

    console.log('Import successful!')
    console.log('Products imported:', data.length)

    await supabase.auth.signOut()

  } catch (error) {
    console.error('Import failed:', error.message)
  }
}

importProducts()