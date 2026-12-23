
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function formatPrice(price, currency) {
  if (price === null || price === undefined) return 'Request a quote'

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

function Store() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedOffers, setSelectedOffers] = useState({})
  const [checkoutProduct, setCheckoutProduct] = useState(null)
  const [checkoutOffer, setCheckoutOffer] = useState(null)

  const [user, setUser] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')

  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')

  useEffect(() => {
    let active = true

    async function loadStore() {
      setLoading(true)
      setError('')

      try {
        const [productResult, authResult] = await Promise.all([
          supabase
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
            .eq('status', 'published')
            .order('display_order', { ascending: true }),

          supabase.auth.getUser(),
        ])

        if (productResult.error) throw productResult.error

        if (authResult.error) {
          console.warn('Unable to read customer session:', authResult.error)
        }

        if (!active) return

        const availableProducts = (productResult.data || []).map((product) => {
          const offers = (product.store_product_licences || []).filter(
            (offer) =>
              offer.is_active &&
              offer.store_licence_types?.is_active
          )

          return {
            ...product,
            availableOffers: offers,
          }
        })

        setProducts(availableProducts)
        setUser(authResult.data?.user || null)

        if (authResult.data?.user) {
          setCustomerEmail(authResult.data.user.email || '')
          setCustomerName(
            authResult.data.user.user_metadata?.full_name ||
            authResult.data.user.user_metadata?.name ||
            ''
          )
        }

        const defaults = {}

        availableProducts.forEach((product) => {
          if (product.availableOffers.length > 0) {
            defaults[product.id] = product.availableOffers[0].id
          }
        })

        setSelectedOffers(defaults)
      } catch (err) {
        console.error('Store catalogue error:', err)

        if (active) {
          setError(
            'Unable to load products right now. Please refresh and try again.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadStore()

    return () => {
      active = false
    }
  }, [])

  function handleOfferChange(productId, offerId) {
    setSelectedOffers((current) => ({
      ...current,
      [productId]: offerId,
    }))
  }

  function openCheckout(product, offer) {
    setCheckoutProduct(product)
    setCheckoutOffer(offer)
    setCheckoutError('')
  }

  function closeCheckout() {
    if (checkoutLoading) return

    setCheckoutProduct(null)
    setCheckoutOffer(null)
    setCheckoutError('')
  }

  async function handleCheckout(event) {
    event.preventDefault()
    setCheckoutError('')

    if (!checkoutProduct || !checkoutOffer) {
      setCheckoutError('Please select a product and licence.')
      return
    }

    if (checkoutOffer.is_quote_only) {
      setCheckoutError(
        'This licence requires a quotation and cannot be purchased directly.'
      )
      return
    }

    if (
      String(checkoutOffer.currency || '').toUpperCase() !== 'NGN' ||
      !Number.isFinite(Number(checkoutOffer.price)) ||
      Number(checkoutOffer.price) <= 0
    ) {
      setCheckoutError(
        'This option is not currently configured for Paystack checkout.'
      )
      return
    }

    if (!user) {
      if (!customerName.trim() || !customerEmail.trim()) {
        setCheckoutError('Enter your full name and email address.')
        return
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

      if (!emailPattern.test(customerEmail.trim())) {
        setCheckoutError('Enter a valid email address.')
        return
      }
    }

    setCheckoutLoading(true)

    try {
      const callbackUrl =
        `${window.location.origin}${window.location.pathname}#/store/payment-return`

      const requestBody = {
        product_id: checkoutProduct.id,
        licence_type_id: checkoutOffer.licence_type_id,
        callback_url: callbackUrl,
      }

      if (!user) {
        requestBody.full_name = customerName.trim()
        requestBody.email = customerEmail.trim().toLowerCase()
      } else if (customerName.trim()) {
        requestBody.full_name = customerName.trim()
      }

     const isLocalTest =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'

const initializeFunction = isLocalTest
  ? 'initialize-paystack-test'
  : 'initialize-paystack'

const { data, error: functionError } =
  await supabase.functions.invoke(initializeFunction, {
    body: requestBody,
  })

      if (functionError) {
        console.error('Checkout function error:', functionError)
        throw new Error(
          data?.message || 'Unable to start checkout. Please try again.'
        )
      }

      if (!data?.success || !data?.authorization_url) {
        throw new Error(
          data?.message || 'Paystack did not return a checkout link.'
        )
      }

      window.location.assign(data.authorization_url)
    } catch (err) {
      console.error('Store checkout error:', err)
      setCheckoutError(
        err.message || 'Unable to start payment. Please try again.'
      )
      setCheckoutLoading(false)
    }
  }

  if (loading) {
    return (
      <main className="store-page">
        <p>Loading the digital store...</p>
      </main>
    )
  }

  return (
    <main className="store-page">
      <header className="store-header">
        <p className="store-eyebrow">YUNG MORA DIGITAL STORE</p>
        <h1>Find Your Sound.</h1>
        <p>
          Explore beats, sound packs and digital products.
          Choose the licence that works for your project.
        </p>
      </header>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {!error && products.length === 0 && (
        <section className="store-empty">
          <h2>Nothing in the store just yet.</h2>
          <p>New digital products will be available here soon.</p>
        </section>
      )}

      <section className="store-product-grid">
        {products.map((product) => {
          const offers = product.availableOffers
          const selectedOffer = offers.find(
            (offer) => offer.id === selectedOffers[product.id]
          )

          return (
            <article className="store-product-card" key={product.id}>
              {product.store_categories?.name && (
                <p className="store-product-category">
                  {product.store_categories.name}
                </p>
              )}

              <h2>{product.name}</h2>

              {product.short_description && (
                <p>{product.short_description}</p>
              )}

              {!product.short_description && product.description && (
                <p>{product.description}</p>
              )}

              {product.version && (
                <p className="store-product-meta">
                  Version: {product.version}
                </p>
              )}

              {offers.length > 0 ? (
                <>
                  <label htmlFor={`licence-${product.id}`}>
                    Choose a licence
                  </label>

                  <select
                    id={`licence-${product.id}`}
                    value={selectedOffers[product.id] || ''}
                    onChange={(event) =>
                      handleOfferChange(product.id, event.target.value)
                    }
                  >
                    {offers.map((offer) => {
                      const licence = offer.store_licence_types

                      return (
                        <option key={offer.id} value={offer.id}>
                          {licence?.name || 'Licence'} —{' '}
                          {offer.is_quote_only
                            ? 'Request a quote'
                            : formatPrice(offer.price, offer.currency)}
                        </option>
                      )
                    })}
                  </select>

                  {selectedOffer && (
                    <div className="store-selected-offer">
                      <strong>
                        {selectedOffer.is_quote_only
                          ? 'Request a quote'
                          : formatPrice(
                              selectedOffer.price,
                              selectedOffer.currency
                            )}
                      </strong>

                      {selectedOffer.store_licence_types?.terms && (
                        <p>
                          {selectedOffer.store_licence_types.terms}
                        </p>
                      )}

                      {selectedOffer.is_quote_only ? (
                        <Link
                          className="store-action-button"
                          to="/contact"
                        >
                          Contact us for a quote
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="store-action-button"
                          onClick={() =>
                            openCheckout(product, selectedOffer)
                          }
                        >
                          Buy this licence
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="store-unavailable">
                  Pricing will be announced soon.
                </p>
              )}
            </article>
          )
        })}
      </section>

      {checkoutProduct && checkoutOffer && (
        <div
          className="store-checkout-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCheckout()
          }}
        >
          <section
            className="store-checkout-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-checkout-title"
          >
            <button
              type="button"
              className="store-checkout-close"
              onClick={closeCheckout}
              disabled={checkoutLoading}
              aria-label="Close checkout"
            >
              ×
            </button>

            <p className="store-eyebrow">SECURE CHECKOUT</p>
            <h2 id="store-checkout-title">Complete your purchase</h2>

            <div className="store-checkout-summary">
              <p><strong>Product:</strong> {checkoutProduct.name}</p>
              <p>
                <strong>Licence:</strong>{' '}
                {checkoutOffer.store_licence_types?.name}
              </p>
              <p>
                <strong>Amount:</strong>{' '}
                {formatPrice(checkoutOffer.price, checkoutOffer.currency)}
              </p>
            </div>

            {user ? (
              <div className="store-customer-session">
                <p>Checking out as a registered customer.</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p>
                  Your purchase will be associated with your store account.
                </p>
                <Link to="/store/account">View your store account</Link>
              </div>
            ) : (
              <>
                <p>
                  You can purchase without creating an account.
                  Enter your details below.
                </p>

                <form onSubmit={handleCheckout}>
                  <label htmlFor="checkout-name">Full name</label>
                  <input
                    id="checkout-name"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    required
                  />

                  <label htmlFor="checkout-email">Email address</label>
                  <input
                    id="checkout-email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    required
                  />

                  <p>
                    Already have an account?{' '}
                    <Link to="/store/login">Sign in</Link>
                  </p>

                  {checkoutError && (
                    <p className="error-message" role="alert">
                      {checkoutError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="store-action-button"
                    disabled={checkoutLoading}
                  >
                    {checkoutLoading ? 'Preparing payment...' : 'Continue to Paystack'}
                  </button>
                </form>
              </>
            )}

            {user && (
              <form onSubmit={handleCheckout}>
                {checkoutError && (
                  <p className="error-message" role="alert">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="submit"
                  className="store-action-button"
                  disabled={checkoutLoading}
                >
                  {checkoutLoading ? 'Preparing payment...' : 'Continue to Paystack'}
                </button>
              </form>
            )}

            <p className="store-payment-note">
              Payments are processed securely through Paystack.
            </p>
          </section>
        </div>
      )}
    </main>
  )
}

export default Store
