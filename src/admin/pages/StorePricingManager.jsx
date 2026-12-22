
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const emptyLicenceForm = {
  code: '',
  name: '',
  duration_days: '',
  licence_kind: 'fixed',
  terms: '',
  is_active: true,
}

const emptyPriceForm = {
  product_id: '',
  licence_type_id: '',
  price: '',
  currency: 'NGN',
  is_quote_only: false,
  is_active: true,
}

function StorePricingManager() {
  const [activeTab, setActiveTab] = useState('licences')

  const [licences, setLicences] = useState([])
  const [products, setProducts] = useState([])
  const [prices, setPrices] = useState([])

  const [licenceForm, setLicenceForm] = useState(emptyLicenceForm)
  const [priceForm, setPriceForm] = useState(emptyPriceForm)

  const [editingLicenceId, setEditingLicenceId] = useState(null)
  const [editingPriceId, setEditingPriceId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadManagerData()
  }, [])

  async function loadManagerData() {
    setLoading(true)
    setError('')

    try {
      const [licenceResult, productResult, priceResult] =
        await Promise.all([
          supabase
            .from('store_licence_types')
            .select('*')
            .order('created_at', { ascending: true }),

          supabase
            .from('store_products')
            .select('id, name, status')
            .order('name'),

          supabase
            .from('store_product_licences')
            .select(`
              *,
              store_products(name),
              store_licence_types(name, code)
            `)
            .order('created_at', { ascending: false }),
        ])

      if (licenceResult.error) throw licenceResult.error
      if (productResult.error) throw productResult.error
      if (priceResult.error) throw priceResult.error

      setLicences(licenceResult.data || [])
      setProducts(productResult.data || [])
      setPrices(priceResult.data || [])
    } catch (err) {
      console.error('Store pricing manager error:', err)
      setError(err.message || 'Unable to load pricing information.')
    } finally {
      setLoading(false)
    }
  }

  function updateLicenceField(field, value) {
    setLicenceForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function updatePriceField(field, value) {
    setPriceForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function resetLicenceForm() {
    setLicenceForm(emptyLicenceForm)
    setEditingLicenceId(null)
  }

  function resetPriceForm() {
    setPriceForm(emptyPriceForm)
    setEditingPriceId(null)
  }

  async function handleLicenceSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const code = licenceForm.code.trim().toUpperCase()
    const name = licenceForm.name.trim()

    if (!code || !name) {
      setError('Licence code and name are required.')
      return
    }

    const isPermanent = licenceForm.licence_kind === 'permanent'
    const isCustom = licenceForm.licence_kind === 'custom'
    const durationDays = isPermanent || isCustom
      ? null
      : Number(licenceForm.duration_days)

    if (!isPermanent && !isCustom &&
        (!Number.isInteger(durationDays) || durationDays <= 0)) {
      setError('Enter a valid duration greater than zero.')
      return
    }

    const payload = {
      code,
      name,
      duration_days: durationDays,
      is_permanent: isPermanent,
      is_custom: isCustom,
      terms: licenceForm.terms.trim() || null,
      is_active: licenceForm.is_active,
      updated_at: new Date().toISOString(),
    }

    setSaving(true)

    try {
      let result

      if (editingLicenceId) {
        result = await supabase
          .from('store_licence_types')
          .update(payload)
          .eq('id', editingLicenceId)
      } else {
        result = await supabase
          .from('store_licence_types')
          .insert(payload)
      }

      if (result.error) throw result.error

      resetLicenceForm()
      await loadManagerData()
      setSuccess(
        editingLicenceId
          ? 'Licence type updated successfully.'
          : 'Licence type created successfully.'
      )
    } catch (err) {
      console.error('Licence save error:', err)
      setError(err.message || 'Unable to save licence type.')
    } finally {
      setSaving(false)
    }
  }

  function handleEditLicence(licence) {
    setLicenceForm({
      code: licence.code,
      name: licence.name,
      duration_days: licence.duration_days ?? '',
      licence_kind: licence.is_permanent
        ? 'permanent'
        : licence.is_custom
          ? 'custom'
          : 'fixed',
      terms: licence.terms || '',
      is_active: licence.is_active,
    })

    setEditingLicenceId(licence.id)
    setActiveTab('licences')
    setError('')
    setSuccess('')
  }

  async function handleDeleteLicence(licence) {
    const inUse = prices.some(
      (price) => price.licence_type_id === licence.id
    )

    if (inUse) {
      setError(
        'This licence is assigned to products. Deactivate it instead of deleting it.'
      )
      return
    }

    if (!window.confirm(`Delete the "${licence.name}" licence type?`)) {
      return
    }

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('store_licence_types')
      .delete()
      .eq('id', licence.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await loadManagerData()
    setSuccess('Licence type deleted successfully.')
  }

  async function handlePriceSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!priceForm.product_id || !priceForm.licence_type_id) {
      setError('Select a product and a licence type.')
      return
    }

    const amount = priceForm.is_quote_only
      ? null
      : Number(priceForm.price)

    const currency = priceForm.is_quote_only
      ? null
      : priceForm.currency.trim().toUpperCase()

    if (!priceForm.is_quote_only &&
        (!Number.isFinite(amount) || amount < 0)) {
      setError('Enter a valid price of zero or more.')
      return
    }

    if (!priceForm.is_quote_only &&
        !/^[A-Z]{3}$/.test(currency)) {
      setError('Currency must be a three-letter code, such as NGN or USD.')
      return
    }

    const payload = {
      product_id: priceForm.product_id,
      licence_type_id: priceForm.licence_type_id,
      price: amount,
      currency,
      is_quote_only: priceForm.is_quote_only,
      is_active: priceForm.is_active,
      updated_at: new Date().toISOString(),
    }

    setSaving(true)

    try {
      let result

      if (editingPriceId) {
        result = await supabase
          .from('store_product_licences')
          .update(payload)
          .eq('id', editingPriceId)
      } else {
        result = await supabase
          .from('store_product_licences')
          .upsert(payload, {
            onConflict: 'product_id,licence_type_id',
          })
      }

      if (result.error) throw result.error

      resetPriceForm()
      await loadManagerData()
      setSuccess(
        editingPriceId
          ? 'Product pricing updated successfully.'
          : 'Product pricing saved successfully.'
      )
    } catch (err) {
      console.error('Product pricing error:', err)
      setError(err.message || 'Unable to save product pricing.')
    } finally {
      setSaving(false)
    }
  }

  function handleEditPrice(price) {
    setPriceForm({
      product_id: price.product_id,
      licence_type_id: price.licence_type_id,
      price: price.price ?? '',
      currency: price.currency || 'NGN',
      is_quote_only: price.is_quote_only,
      is_active: price.is_active,
    })

    setEditingPriceId(price.id)
    setActiveTab('pricing')
    setError('')
    setSuccess('')
  }

  async function handleDeletePrice(price) {
    if (!window.confirm('Delete this product pricing option?')) {
      return
    }

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('store_product_licences')
      .delete()
      .eq('id', price.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await loadManagerData()
    setSuccess('Product pricing option deleted.')
  }

  function formatPrice(price) {
    if (price.is_quote_only) return 'Request a quote'

    return `${price.currency} ${Number(price.price).toLocaleString()}`
  }

  if (loading) {
    return (
      <div className="admin-page">
        <p>Loading store pricing manager...</p>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Store Pricing & Licensing</h1>
          <p>
            Define licence types and configure pricing for individual products.
          </p>
        </div>
      </div>

      {success && (
        <p className="success-message" role="status">
          {success}
        </p>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <div className="management-tabs">
        <button
          type="button"
          className={activeTab === 'licences' ? 'active' : ''}
          onClick={() => {
            setActiveTab('licences')
            setError('')
            setSuccess('')
          }}
        >
          Licence Types
        </button>

        <button
          type="button"
          className={activeTab === 'pricing' ? 'active' : ''}
          onClick={() => {
            setActiveTab('pricing')
            setError('')
            setSuccess('')
          }}
        >
          Product Pricing
        </button>
      </div>

      {activeTab === 'licences' && (
        <div className="management-workspace">
          <form className="admin-form" onSubmit={handleLicenceSubmit}>
            <h2>
              {editingLicenceId ? 'Edit Licence Type' : 'Add Licence Type'}
            </h2>

            <div className="form-group">
              <label>Licence Code</label>
              <input
                value={licenceForm.code}
                onChange={(e) => updateLicenceField('code', e.target.value)}
                placeholder="e.g. BASIC, PREMIUM, UNLIMITED"
                required
              />
            </div>

            <div className="form-group">
              <label>Licence Name</label>
              <input
                value={licenceForm.name}
                onChange={(e) => updateLicenceField('name', e.target.value)}
                placeholder="e.g. Premium Licence"
                required
              />
            </div>

            <div className="form-group">
              <label>Licence Duration Type</label>
              <select
                value={licenceForm.licence_kind}
                onChange={(e) =>
                  updateLicenceField('licence_kind', e.target.value)
                }
              >
                <option value="fixed">Fixed Duration</option>
                <option value="permanent">Permanent</option>
                <option value="custom">Custom Duration</option>
              </select>
            </div>

            {licenceForm.licence_kind === 'fixed' && (
              <div className="form-group">
                <label>Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={licenceForm.duration_days}
                  onChange={(e) =>
                    updateLicenceField('duration_days', e.target.value)
                  }
                  placeholder="e.g. 30 or 90"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Licence Terms</label>
              <textarea
                rows="4"
                value={licenceForm.terms}
                onChange={(e) => updateLicenceField('terms', e.target.value)}
                placeholder="Describe what this licence allows."
              />
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={licenceForm.is_active}
                  onChange={(e) =>
                    updateLicenceField('is_active', e.target.checked)
                  }
                />
                Active licence type
              </label>
            </div>

            <div className="management-actions">
              <button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingLicenceId ? 'Update Licence' : 'Create Licence'}
              </button>

              {editingLicenceId && (
                <button type="button" onClick={resetLicenceForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <section className="management-list">
            <h2>Existing Licence Types</h2>

            {licences.length === 0 && (
              <p>No licence types have been created yet.</p>
            )}

            {licences.map((licence) => (
              <article className="management-card" key={licence.id}>
                <div>
                  <h3>{licence.name}</h3>
                  <p>Code: {licence.code}</p>
                  <p>
                    Duration:{' '}
                    {licence.is_permanent
                      ? 'Permanent'
                      : licence.is_custom
                        ? 'Custom'
                        : `${licence.duration_days} days`}
                  </p>
                  <span className={`status-badge ${licence.is_active ? 'published' : 'archived'}`}>
                    {licence.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="management-actions">
                  <button type="button" onClick={() => handleEditLicence(licence)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeleteLicence(licence)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="management-workspace">
          <form className="admin-form" onSubmit={handlePriceSubmit}>
            <h2>
              {editingPriceId ? 'Edit Product Pricing' : 'Add Product Pricing'}
            </h2>

            <div className="form-group">
              <label>Product</label>
              <select
                value={priceForm.product_id}
                onChange={(e) => updatePriceField('product_id', e.target.value)}
                required
              >
                <option value="">Select a product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.status})
                  </option>
                ))}
              </select>
              {products.length === 0 && (
                <small>Create a product in Store Manager before adding pricing.</small>
              )}
            </div>

            <div className="form-group">
              <label>Licence Type</label>
              <select
                value={priceForm.licence_type_id}
                onChange={(e) =>
                  updatePriceField('licence_type_id', e.target.value)
                }
                required
              >
                <option value="">Select a licence</option>
                {licences.filter((licence) => licence.is_active).map((licence) => (
                  <option key={licence.id} value={licence.id}>
                    {licence.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={priceForm.is_quote_only}
                  onChange={(e) =>
                    updatePriceField('is_quote_only', e.target.checked)
                  }
                />
                Quote-only pricing
              </label>
            </div>

            {!priceForm.is_quote_only && (
              <>
                <div className="form-group">
                  <label>Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={priceForm.price}
                    onChange={(e) => updatePriceField('price', e.target.value)}
                    placeholder="Enter product price"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Currency Code</label>
                  <input
                    maxLength="3"
                    value={priceForm.currency}
                    onChange={(e) =>
                      updatePriceField('currency', e.target.value.toUpperCase())
                    }
                    placeholder="NGN"
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={priceForm.is_active}
                  onChange={(e) =>
                    updatePriceField('is_active', e.target.checked)
                  }
                />
                Active pricing option
              </label>
            </div>

            <div className="management-actions">
              <button
                type="submit"
                disabled={saving || products.length === 0 || licences.length === 0}
              >
                {saving ? 'Saving...' : editingPriceId ? 'Update Pricing' : 'Save Pricing'}
              </button>

              {editingPriceId && (
                <button type="button" onClick={resetPriceForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <section className="management-list">
            <h2>Product Pricing Options</h2>

            {prices.length === 0 && (
              <p>No product pricing options have been created yet.</p>
            )}

            {prices.map((price) => (
              <article className="management-card" key={price.id}>
                <div>
                  <h3>{price.store_products?.name || 'Unknown product'}</h3>
                  <p>
                    Licence: {price.store_licence_types?.name || 'Unknown licence'}
                  </p>
                  <p>Price: {formatPrice(price)}</p>
                  <span className={`status-badge ${price.is_active ? 'published' : 'archived'}`}>
                    {price.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="management-actions">
                  <button type="button" onClick={() => handleEditPrice(price)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeletePrice(price)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  )
}

export default StorePricingManager
