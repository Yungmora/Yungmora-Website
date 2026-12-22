
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const initialForm = {
  category_id: '',
  name: '',
  slug: '',
  short_description: '',
  description: '',
  version: '1.0.0',
  compatibility: '',
  requirements: '',
  status: 'draft',
  is_featured: false,
  display_order: 0,
}

function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function StoreManager() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(initialForm)

  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadStoreData()
  }, [])

  async function loadStoreData() {
    setLoading(true)
    setError('')

    try {
      const [categoryResult, productResult] = await Promise.all([
        supabase
          .from('store_categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order'),

        supabase
          .from('store_products')
          .select('*, store_categories(name)')
          .order('display_order'),
      ])

      if (categoryResult.error) throw categoryResult.error
      if (productResult.error) throw productResult.error

      setCategories(categoryResult.data || [])
      setProducts(productResult.data || [])
    } catch (err) {
      console.error('Store Manager loading error:', err)
      setError('Unable to load store data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function updateField(field, value) {
    setForm((current) => {
      const updated = { ...current, [field]: value }

      if (field === 'name' && !editingId) {
        updated.slug = createSlug(value)
      }

      return updated
    })
  }

  function resetForm() {
    setForm(initialForm)
    setEditingId(null)
    setError('')
    setSuccess('')
  }

  function handleEdit(product) {
    setEditingId(product.id)

    setForm({
      category_id: product.category_id || '',
      name: product.name || '',
      slug: product.slug || '',
      short_description: product.short_description || '',
      description: product.description || '',
      version: product.version || '1.0.0',
      compatibility: Array.isArray(product.compatibility)
        ? product.compatibility.join(', ')
        : '',
      requirements: product.requirements || '',
      status: product.status || 'draft',
      is_featured: product.is_featured || false,
      display_order: product.display_order ?? 0,
    })

    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.category_id) {
      setError('Please select a product category.')
      return
    }

    if (!form.name.trim() || !form.slug.trim()) {
      setError('Product name and slug are required.')
      return
    }

    const productData = {
      category_id: form.category_id,
      name: form.name.trim(),
      slug: form.slug.trim(),
      short_description: form.short_description.trim() || null,
      description: form.description.trim() || null,
      version: form.version.trim() || '1.0.0',
      compatibility: form.compatibility
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      requirements: form.requirements.trim() || null,
      status: form.status,
      is_featured: form.is_featured,
      display_order: Number(form.display_order) || 0,
    }

    setSaving(true)

    try {
      let result

      if (editingId) {
        result = await supabase
          .from('store_products')
          .update(productData)
          .eq('id', editingId)
      } else {
        result = await supabase
          .from('store_products')
          .insert([productData])
      }

      if (result.error) throw result.error

      setSuccess(
        editingId
          ? 'Product updated successfully.'
          : 'Product created successfully.'
      )

      resetForm()
      setSuccess(
        editingId
          ? 'Product updated successfully.'
          : 'Product created successfully.'
      )

      await loadStoreData()
    } catch (err) {
      console.error('Store product save error:', err)
      setError(err.message || 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      const { error: deleteError } = await supabase
        .from('store_products')
        .delete()
        .eq('id', product.id)

      if (deleteError) throw deleteError

      setSuccess('Product deleted successfully.')

      if (editingId === product.id) {
        resetForm()
      }

      await loadStoreData()
    } catch (err) {
      console.error('Store product deletion error:', err)
      setError(err.message || 'Unable to delete product.')
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-page-header">
        <div>
          <h1>Store Manager</h1>
          <p>Create and manage products in the Yung Mora Digital Store.</p>
        </div>
      </header>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="success-message" role="status">
          {success}
        </p>
      )}

      <section className="management-workspace">
        <div className="management-heading">
          <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="product-name">Product Name</label>
            <input
              id="product-name"
              type="text"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Enter product name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-slug">Product Slug</label>
            <input
              id="product-slug"
              type="text"
              value={form.slug}
              onChange={(e) => updateField('slug', createSlug(e.target.value))}
              placeholder="product-name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-category">Category</label>
            <select
              id="product-category"
              value={form.category_id}
              onChange={(e) => updateField('category_id', e.target.value)}
              required
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="product-short-description">
              Short Description
            </label>
            <textarea
              id="product-short-description"
              value={form.short_description}
              onChange={(e) =>
                updateField('short_description', e.target.value)
              }
              placeholder="A brief product introduction"
              rows="2"
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-description">Full Description</label>
            <textarea
              id="product-description"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the product"
              rows="5"
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-version">Version</label>
            <input
              id="product-version"
              type="text"
              value={form.version}
              onChange={(e) => updateField('version', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-compatibility">
              Compatibility
            </label>
            <input
              id="product-compatibility"
              type="text"
              value={form.compatibility}
              onChange={(e) =>
                updateField('compatibility', e.target.value)
              }
              placeholder="FL Studio, Windows, macOS"
            />
            <small>Separate each item with a comma.</small>
          </div>

          <div className="form-group">
            <label htmlFor="product-requirements">Requirements</label>
            <textarea
              id="product-requirements"
              value={form.requirements}
              onChange={(e) => updateField('requirements', e.target.value)}
              placeholder="Any additional requirements"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label htmlFor="product-status">Publication Status</label>
            <select
              id="product-status"
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="product-order">Display Order</label>
            <input
              id="product-order"
              type="number"
              value={form.display_order}
              onChange={(e) =>
                updateField('display_order', e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) =>
                  updateField('is_featured', e.target.checked)
                }
              />
              {' '}Feature this product
            </label>
          </div>

          <div className="management-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Product'
                  : 'Create Product'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="management-workspace">
        <div className="management-heading">
          <h2>Existing Products ({products.length})</h2>
        </div>

        {loading ? (
          <p>Loading products...</p>
        ) : products.length === 0 ? (
          <p>No products have been created yet.</p>
        ) : (
          <div className="management-list">
            {products.map((product) => (
              <article className="management-card" key={product.id}>
                <div>
                  <h3>{product.name}</h3>

                  <p>
                    Category: {product.store_categories?.name || 'Unknown'}
                  </p>

                  <p>{product.short_description}</p>

                  <span className={`status-badge ${product.status}`}>
                    {product.status}
                  </span>

                  {product.is_featured && (
                    <span> Featured</span>
                  )}
                </div>

                <div className="management-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(product)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(product)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default StoreManager
