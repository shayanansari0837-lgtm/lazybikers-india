import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// If the keys are missing (e.g. not yet added on Vercel) the shop still works
// with the built-in product list instead of crashing; the admin shows a warning.
export const supabase =
  supabaseUrl && supabasePublishableKey ? createClient(supabaseUrl, supabasePublishableKey) : null

if (!supabase) console.warn('Supabase keys missing — using the built-in product list.')
