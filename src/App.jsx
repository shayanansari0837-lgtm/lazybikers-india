import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import './App.css'
import './animations.css'
import Layout from './components/Layout'
import NotFound from './components/NotFound'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import { About, Contact, Policy } from './pages/InfoPages'
import ProductPage from './pages/ProductPage'
import TrackOrder from './pages/TrackOrder'
import Products from './Products'

// Loaded only when someone opens /admin, so shoppers don't download it.
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))

function App() {
  return (
    <Routes>
      <Route path="admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Products />} />
        <Route path="collections/:slug" element={<Products />} />
        <Route path="product/:slug" element={<ProductPage />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="track-order" element={<TrackOrder />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="policies/:slug" element={<Policy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
