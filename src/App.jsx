import { Route, Routes } from 'react-router-dom'
import './App.css'
import './animations.css'
import Layout from './components/Layout'
import Home from './pages/Home'
import ProductPage from './pages/ProductPage'
import Products from './Products'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Products />} />
        <Route path="collections/:slug" element={<Products />} />
        <Route path="product/:slug" element={<ProductPage />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}

export default App
