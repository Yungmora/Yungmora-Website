
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function Store() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProducts() {
      try {
        const { data, error: fetchError } = await supabase
          .from('store_products')
          .select('*')

        if (fetchError) {
          throw fetchError
        }

        setProducts(data || [])
      } catch (err) {
        console.error('Store catalogue error:', err)
        setError('Unable to load products. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  return (
    <main className="store-page">
      <h1>Yung Mora Digital Store</h1>
      <p>Explore beats, sound packs and digital products.</p>

      {loading && <p>Loading products...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <p>No products are available yet. Check back soon.</p>
      )}

      <section className="store-product-grid">
        {products.map((product) => (
          <article key={product.id} className="store-product-card">
            <h2>{product.name}</h2>
            {product.description && <p>{product.description}</p>}
          </article>
        ))}
      </section>
    </main>
  )
}

export default Store
