
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './StoreCatalogue.css'

function getLowestPrice(product) {
  const prices = (product.availableOffers || [])
    .filter(
      (offer) =>
        !offer.is_quote_only &&
        Number.isFinite(Number(offer.price)) &&
        Number(offer.price) > 0
    )
    .map((offer) => Number(offer.price))

  return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY
}

function StoreCatalogue({
  products,
  selectedOffers,
  onOfferChange,
  onCheckout,
  formatPrice,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState('featured')

  const categories = useMemo(() => {
    return [
      ...new Set(
        products
          .map((product) => product.store_categories?.name)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b))
  }, [products])

  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    const result = products.filter((product) => {
      const category = product.store_categories?.name || ''

      const matchesCategory =
        selectedCategory === 'all' ||
        category === selectedCategory

      const searchableText = [
        product.name,
        product.short_description,
        product.description,
        category,
        product.version,
        ...(product.compatibility || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return matchesCategory && (!search || searchableText.includes(search))
    })

    return [...result].sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name)
      }

      if (sortBy === 'price-asc') {
        return getLowestPrice(a) - getLowestPrice(b)
      }

      if (sortBy === 'price-desc') {
        return getLowestPrice(b) - getLowestPrice(a)
      }

      if (a.is_featured !== b.is_featured) {
        return Number(b.is_featured) - Number(a.is_featured)
      }

      return (a.display_order || 0) - (b.display_order || 0)
    })
  }, [products, searchTerm, selectedCategory, sortBy])

  function clearFilters() {
    setSearchTerm('')
    setSelectedCategory('all')
    setSortBy('featured')
  }

  return (
    <>
      <section className="store-catalogue-toolbar" aria-label="Product filters">
        <div className="store-catalogue-search">
          <label htmlFor="store-search">Search products</label>
          <input
            id="store-search"
            type="search"
            placeholder="Search beats, sound packs and more..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="store-catalogue-filter">
          <label htmlFor="store-category-filter">Category</label>
          <select
            id="store-category-filter"
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="store-catalogue-filter">
          <label htmlFor="store-sort">Sort by</label>
          <select
            id="store-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="featured">Featured first</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="price-asc">Price: Low to high</option>
            <option value="price-desc">Price: High to low</option>
          </select>
        </div>

        <button
          type="button"
          className="store-clear-filters"
          onClick={clearFilters}
          disabled={
            !searchTerm &&
            selectedCategory === 'all' &&
            sortBy === 'featured'
          }
        >
          Clear filters
        </button>
      </section>

      <div className="store-catalogue-results" aria-live="polite">
        <p>
          Showing <strong>{filteredProducts.length}</strong>{' '}
          of <strong>{products.length}</strong> products
        </p>
      </div>

      {filteredProducts.length === 0 ? (
        <section className="store-empty store-no-results">
          <h2>No matching products</h2>
          <p>
            Try another search term or change your category filter.
          </p>
          <button
            type="button"
            className="store-action-button"
            onClick={clearFilters}
          >
            Show all products
          </button>
        </section>
      ) : (
        <section className="store-product-grid">
          {filteredProducts.map((product) => {
            const offers = product.availableOffers || []

            const selectedOffer = offers.find(
              (offer) => offer.id === selectedOffers[product.id]
            )

            return (
              <article className="store-product-card" key={product.id}>
                {product.is_featured && (
                  <span className="store-featured-label">
                    Featured
                  </span>
                )}

                {product.store_categories?.name && (
                  <p className="store-product-category">
                    {product.store_categories.name}
                  </p>
                )}

                <h2>
                  <Link
                    to={`/store/product/${encodeURIComponent(product.slug)}`}
                    className="store-product-title-link"
                  >
                    {product.name}
                  </Link>
                </h2>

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

                <Link
                  to={`/store/product/${encodeURIComponent(product.slug)}`}
                  className="store-product-details-link"
                >
                  View product details →
                </Link>

                {offers.length > 0 ? (
                  <>
                    <label htmlFor={`licence-${product.id}`}>
                      Choose a licence
                    </label>

                    <select
                      id={`licence-${product.id}`}
                      value={selectedOffers[product.id] || ''}
                      onChange={(event) =>
                        onOfferChange(product.id, event.target.value)
                      }
                    >
                      {offers.map((offer) => (
                        <option key={offer.id} value={offer.id}>
                          {offer.store_licence_types?.name || 'Licence'} ——{' '}
                          {offer.is_quote_only
                            ? 'Request a quote'
                            : formatPrice(offer.price, offer.currency)}
                        </option>
                      ))}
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
                              onCheckout(product, selectedOffer)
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
      )}
    </>
  )
}

export default StoreCatalogue
