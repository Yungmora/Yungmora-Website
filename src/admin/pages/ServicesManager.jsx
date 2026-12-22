
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const initialForm = {
  title: '',
  description: '',
  starting_price: '',
  pricing_note: 'Negotiable. Final quotation depends on project requirements.',
  service_features: '',
  display_order: '0',
  status: 'draft'
}

const statusOptions = ['draft', 'published', 'archived']

function ServicesManager() {
  const [services, setServices] = useState([])
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    fetchServices()
  }, [])

  async function fetchServices() {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .order('display_order', { ascending: true })

      if (error) throw error

      console.log('Fetched services:', data)
      setServices(data || [])
    } catch (err) {
      console.error('Fetch services error:', err)
      setError(err.message || 'Unable to load services.')
    } finally {
      setLoading(false)
    }
  }

  function updateField(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value
    }))

    setError('')
    setSuccess('')
  }

  function resetForm() {
    setForm(initialForm)
    setEditingId(null)
    setError('')
    setSuccess('')
  }

  function handleEdit(service) {
    setEditingId(service.id)

    setForm({
      title: service.title || '',
      description: service.description || '',
      starting_price: service.starting_price == null
        ? ''
        : String(service.starting_price),
      pricing_note: service.pricing_note || '',
      service_features: Array.isArray(service.service_features)
        ? service.service_features.join('\n')
        : '',
      display_order: String(service.display_order ?? 0),
      status: service.status || 'draft'
    })

    setError('')
    setSuccess('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const priceInput = String(form.starting_price ?? '').trim()

    const price = priceInput === ''
      ? null
      : Number(priceInput)

    const order = Number(form.display_order)

    if (!form.title.trim()) {
      setError('Service name is required.')
      return
    }

    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setError('Enter a valid price greater than or equal to zero.')
      return
    }

    if (!Number.isInteger(order)) {
      setError('Display order must be a whole number.')
      return
    }

    const features = form.service_features
      .split('\n')
      .map((feature) => feature.trim())
      .filter(Boolean)

    const serviceData = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      starting_price: price,
      currency: 'NGN',
      pricing_note: form.pricing_note.trim() || null,
      service_features: features,
      display_order: order,
      status: form.status,
      updated_at: new Date().toISOString()
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingId) {
        const { data, error } = await supabase
          .from('services')
          .update(serviceData)
          .eq('id', editingId)
          .select()

        if (error) throw error

        if (!data || data.length === 0) {
          throw new Error(
            'No service was updated. Check the record ID and database permissions.'
          )
        }

        setSuccess('Service updated successfully.')
        console.log('Updated service:', data[0])
      } else {
        const { data, error } = await supabase
          .from('services')
          .insert(serviceData)
          .select()

        if (error) throw error

        if (!data || data.length === 0) {
          throw new Error('The service was not created.')
        }

        setSuccess('Service created successfully.')
        console.log('Created service:', data[0])
      }

      setForm(initialForm)
      setEditingId(null)

      await fetchServices()
    } catch (err) {
      console.error('Service save error:', err)
      setError(err.message || 'Unable to save this service.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(service) {
    const confirmed = window.confirm(
      `Delete "${service.title}"? This cannot be undone.`
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', service.id)

      if (error) throw error

      if (editingId === service.id) {
        setForm(initialForm)
        setEditingId(null)
      }

      setSuccess('Service deleted successfully.')
      await fetchServices()
    } catch (err) {
      console.error('Service delete error:', err)
      setError(err.message || 'Unable to delete this service.')
    } finally {
      setSaving(false)
    }
  }

  function formatNaira(price) {
    if (price === null || price === undefined) {
      return 'Custom quotation'
    }

    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0
    }).format(price)
  }

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Services Manager</h1>
        <p>
          Create, edit and manage your professional services,
          pricing and publication status.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            margin: '16px 0',
            borderRadius: '6px',
            background: '#fee2e2',
            color: '#991b1b'
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            margin: '16px 0',
            borderRadius: '6px',
            background: '#dcfce7',
            color: '#166534',
            fontWeight: '600'
          }}
        >
          {success}
        </div>
      )}

      <section className="dashboard-overview">
        <h2>{editingId ? 'Edit Service' : 'Add New Service'}</h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="service-title">Service name</label>
            <input
              id="service-title"
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="e.g. Full Recording Session"
              required
            />
          </div>

          <div>
            <label htmlFor="service-description">Description</label>
            <textarea
              id="service-description"
              name="description"
              rows="4"
              value={form.description}
              onChange={updateField}
              placeholder="Describe what this service offers."
            />
          </div>

          <div>
            <label htmlFor="service-price">Starting price (NGN)</label>
            <input
              id="service-price"
              name="starting_price"
              type="number"
              min="0"
              step="0.01"
              value={form.starting_price}
              onChange={updateField}
              placeholder="Leave empty for custom quotation"
            />
            <p>
              Prices are stored in naira. International currency
              conversion will be handled separately on the public website.
            </p>
          </div>

          <div>
            <label htmlFor="service-pricing-note">Pricing note</label>
            <textarea
              id="service-pricing-note"
              name="pricing_note"
              rows="3"
              value={form.pricing_note}
              onChange={updateField}
              placeholder="Explain negotiation or quotation terms."
            />
          </div>

          <div>
            <label htmlFor="service-features">Service features</label>
            <textarea
              id="service-features"
              name="service_features"
              rows="5"
              value={form.service_features}
              onChange={updateField}
              placeholder={'Enter one feature per line:\nVocal recording\nProfessional mixing\nFinal mastering'}
            />
            <p>Enter one feature per line.</p>
          </div>

          <div>
            <label htmlFor="service-order">Display order</label>
            <input
              id="service-order"
              name="display_order"
              type="number"
              step="1"
              value={form.display_order}
              onChange={updateField}
            />
          </div>

          <div>
            <label htmlFor="service-status">Publication status</label>
            <select
              id="service-status"
              name="status"
              value={form.status}
              onChange={updateField}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Service'
                  : 'Add Service'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel Editing
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="dashboard-overview">
        <h2>Existing Services ({services.length})</h2>

        {loading ? (
          <p>Loading services...</p>
        ) : services.length === 0 ? (
          <p>No services have been added yet.</p>
        ) : (
          services.map((service) => (
            <article
              key={service.id}
              style={{
                padding: '16px 0',
                borderBottom: '1px solid #e5e7eb'
              }}
            >
              <h3>{service.title}</h3>

              <p>{service.description}</p>

              <p>
                <strong>Starting price:</strong>{' '}
                {formatNaira(service.starting_price)}
              </p>

              <p>
                <strong>Currency:</strong> {service.currency || 'NGN'}
              </p>

              <p>
                <strong>Pricing note:</strong>{' '}
                {service.pricing_note || 'Not specified'}
              </p>

              {Array.isArray(service.service_features) &&
                service.service_features.length > 0 && (
                  <ul>
                    {service.service_features.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                )}

              <p>Display order: {service.display_order}</p>
              <p>Publication status: {service.status}</p>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleEdit(service)}
                  disabled={saving}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(service)}
                  disabled={saving}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  )
}

export default ServicesManager
