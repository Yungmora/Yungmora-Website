
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Store.css'

function formatPrice(price, currency) {
  if (price === null || price === undefined) {
    return 'Request a quote'
  }

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 2,
    }).format(Number(price))
  } catch {
    return `${currency || 'NGN'} ${Number(price).toLocaleString()}`
  }
}

function StoreProduct() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [offers, setOffers] = useState([])
  const [selectedOfferId, setSelectedOfferId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProduct() {
      setLoading(true)
      setError('')
      setProduct(null)
      setOffers([])
      setSelectedOfferId('')

      try {
        const { data, error: productError } = await supabase
          .from('store_products')
          .select(`
            id,
            name,
            slug,
            short_description,
            description,
            version,
            compatibility,
            requirements,
            store_categories(name),
            store_product_licences(
              id,
              product_id,
              licence_type_id,
              price,
              currency,
              is_quote_only,
              is_active,
              store_licence_types(
                id,
                code,
                name,
                duration_days,
                is_permanent,
                is_custom,
                terms,
                is_active
              )
            )
          `)
          .eq('slug', slug)
          .eq('status', 'published')
          .maybeSingle()

        if (productError) throw productError

        if (!active) return

        if (!data) {
          setError('This product could not be found or is no longer available.')
          return
        }

        const availableOffers = (
          data.store_product_licences || []
        ).filter(
          (offer) =>
            offer.is_active &&
            offer.store_licence_types?.is_active
        )

        setProduct(data)
        setOffers(availableOffers)

        if (availableOffers.length > 0) {
          setSelectedOfferId(availableOffers[0].id)
        }
      } catch (err) {
        console.error('Store product error:', err)

        if (active) {
          setError(
            'Unable to load this product right now. Please try again.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    if (slug) loadProduct()

    return () => {
      active = false
    }
  }, [slug])

  const selectedOffer = offers.find(
    (offer) => offer.id === selectedOfferId
  )

  function handlePurchase() {
    if (!product || !selectedOffer || selectedOffer.is_quote_only) {
      return
    }

    navigate(
      `/store?product=${encodeURIComponent(product.slug)}&offer=${encodeURIComponent(selectedOffer.id)}`
    )
  }

    if (!slug) {
      return (
        <main className="store-page store-product-page">
          <p className="error-message" role="alert">
            A product address is required.
          </p>
          <Link to="/store">Return to the store</Link>
        </main>
      )
    }

  if (loading) {
    return (
      <main className="store-page store-product-page">
        <p className="store-product-loading">
          Loading product details...
        </p>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="store-page store-product-page">
        <section className="store-empty">
          <h1>Product unavailable</h1>
          <p>{error || 'This product is currently unavailable.'}</p>
          <Link to="/store?browse=guest" className="store-action-button">
            Return to the Store
          </Link>
        </section>
      </main>
    )
  }

  const compatibility = Array.isArray(product.compatibility)
    ? product.compatibility
    : []

  return (
    <main className="store-page store-product-page">
      <nav className="store-product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/store?browse=guest">Digital Store</Link>
        <span aria-hidden="true">/</span>
        <span>{product.name}</span>
      </nav>

      <div className="store-product-detail">
        <section className="store-product-information">
          {product.store_categories?.name && (
            <p className="store-product-category">
              {product.store_categories.name}
            </p>
          )}

          <h1>{product.name}</h1>

          {product.short_description && (
            <p className="store-product-short-description">
              {product.short_description}
            </p>
          )}

          {product.description && (
            <div className="store-product-description">
              <h2>About this product</h2>
              <p>{product.description}</p>
            </div>
          )}

          <div className="store-product-specifications">
            <h2>Product information</h2>

            {product.version && (
              <div className="store-product-spec-row">
                <strong>Version</strong>
                <span>{product.version}</span>
              </div>
            )}

            {compatibility.length > 0 && (
              <div className="store-product-spec-row">
                <strong>Compatibility</strong>
                <span>{compatibility.join(', ')}</span>
              </div>
            )}

            {product.requirements && (
              <div className="store-product-requirements">
                <strong>Requirements</strong>
                <p>{product.requirements}</p>
              </div>
            )}
          </div>
        </section>

        <aside className="store-product-purchase">
          <p className="store-eyebrow">CHOOSE YOUR LICENCE</p>

          {offers.length > 0 ? (
            <>
              <label htmlFor="product-licence">
                Available licences
              </label>

              <select
                id="product-licence"
                value={selectedOfferId}
                onChange={(event) =>
                  setSelectedOfferId(event.target.value)
                }
              >
                {offers.map((offer) => (
                  <option key={offer.id} value={offer.id}>
                    {offer.store_licence_types?.name || 'Licence'}
                  </option>
                ))}
              </select>

              {selectedOffer && (
                <div className="store-product-selected-licence">
                  <h2>
                    {selectedOffer.store_licence_types?.name || 'Selected licence'}
                  </h2>

                  <strong className="store-product-price">
                    {selectedOffer.is_quote_only
                      ? 'Request a quote'
                      : formatPrice(
                          selectedOffer.price,
                          selectedOffer.currency
                        )}
                  </strong>

                  {selectedOffer.store_licence_types?.terms && (
                    <div className="store-product-licence-terms">
                      <h3>Licence terms</h3>
                      <p>
                        {selectedOffer.store_licence_types.terms}
                      </p>
                    </div>
                  )}

                  {selectedOffer.is_quote_only ? (
                    <Link
                      to="/contact"
                      className="store-action-button"
                    >
                      Contact us for a quote
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="store-action-button"
                      onClick={handlePurchase}
                    >
                      Continue to checkout
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="store-unavailable">
              Pricing and licensing options are not currently available.
              Please check back later.
            </p>
          )}

          <p className="store-product-payment-note">
            Secure payment processing through Paystack.
          </p>
        </aside>
      </div>

      <div className="store-product-back">
        <Link to="/store?browse=guest">
          ← Back to all products
        </Link>
      </div>
    </main>
  )
}

export default StoreProduct
