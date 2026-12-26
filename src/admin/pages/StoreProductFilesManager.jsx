
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const BUCKET = 'digital-products'
const MAX_FILE_SIZE = 50 * 1024 * 1024

const EMPTY_FORM = {
  file_label: '',
  version: '1.0.0',
  software_name: '',
  compatibility_notes: '',
  display_order: 0,
}

export default function StoreProductFilesManager() {
  const [products, setProducts] = useState([])
  const [files, setFiles] = useState([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadProducts()
  }, [])

  useEffect(() => {
    if (selectedProduct) loadFiles(selectedProduct)
  }, [selectedProduct])

  async function loadProducts() {
    setLoading(true)
    setError('')

    const { data, error: fetchError } = await supabase
      .from('store_products')
      .select('id, name, status')
      .order('name', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setProducts(data || [])

      if (data?.length) {
        setSelectedProduct(data[0].id)
      }
    }

    setLoading(false)
  }

  async function loadFiles(productId) {
    setError('')

    const { data, error: fetchError } = await supabase
      .from('store_product_files')
      .select(`
        id,
        product_id,
        file_label,
        storage_path,
        file_name,
        file_format,
        mime_type,
        file_size_bytes,
        version,
        software_name,
        compatibility_notes,
        is_active,
        display_order,
        created_at
      `)
      .eq('product_id', productId)
      .order('display_order', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
      return
    }

    setFiles(data || [])
  }

  function updateForm(event) {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: name === 'display_order' ? Number(value) : value,
    }))
  }

  async function handleUpload(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedProduct) {
      setError('Please select a product.')
      return
    }

    if (!selectedFile) {
      setError('Please choose a file to upload.')
      return
    }

    if (!form.file_label.trim()) {
      setError('Please enter a file label.')
      return
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('File exceeds the 50 MB upload limit.')
      return
    }

    setUploading(true)

    const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storagePath = `${selectedProduct}/${Date.now()}_${safeName}`

    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, selectedFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: selectedFile.type || 'application/octet-stream',
      })

    if (storageError) {
      setError(`Storage upload failed: ${storageError.message}`)
      setUploading(false)
      return
    }

    const extension = selectedFile.name.includes('.')
      ? selectedFile.name.split('.').pop().toLowerCase()
      : ''

    const record = {
      product_id: selectedProduct,
      file_label: form.file_label.trim(),
      storage_path: storagePath,
      file_name: selectedFile.name,
      file_format: extension || null,
      mime_type: selectedFile.type || null,
      file_size_bytes: selectedFile.size,
      version: form.version.trim() || '1.0.0',
      software_name: form.software_name.trim() || null,
      compatibility_notes: form.compatibility_notes.trim() || null,
      display_order: Number(form.display_order) || 0,
      is_active: true,
    }

    const { error: insertError } = await supabase
      .from('store_product_files')
      .insert(record)

    if (insertError) {
      const { error: cleanupError } = await supabase.storage
        .from(BUCKET)
        .remove([storagePath])

      let message = `Database save failed: ${insertError.message}`

      if (cleanupError) {
        message += ` Storage cleanup also failed: ${cleanupError.message}`
      }

      setError(message)
      setUploading(false)
      return
    }

    setForm(EMPTY_FORM)
    setSelectedFile(null)

    const input = document.getElementById('product-file-input')
    if (input) input.value = ''

    setSuccess('Product file uploaded and saved successfully.')

    await loadFiles(selectedProduct)
    setUploading(false)
  }

  async function toggleActive(file) {
    setError('')
    setSuccess('')

    const { error: updateError } = await supabase
      .from('store_product_files')
      .update({ is_active: !file.is_active })
      .eq('id', file.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess('File status updated.')
    await loadFiles(selectedProduct)
  }

  async function deleteFile(file) {
    const confirmed = window.confirm(
      `Delete "${file.file_label}" and its stored file? This cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('store_product_files')
      .delete()
      .eq('id', file.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([file.storage_path])

    if (storageError) {
      setError(
        `Database record deleted, but storage cleanup failed: ${storageError.message}`
      )
      await loadFiles(selectedProduct)
      return
    }

    setSuccess('Product file deleted successfully.')
    await loadFiles(selectedProduct)
  }

  function formatSize(bytes) {
    if (bytes == null) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Product File Manager</h1>
          <p>Upload and manage downloadable files for your store products.</p>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="success-message" role="status">
          {success}
        </div>
      )}

      {loading ? (
        <p>Loading products...</p>
      ) : (
        <>
          <section className="management-workspace">
            <div className="management-heading">
              <h2>Upload Product File</h2>
            </div>

            <form className="admin-form" onSubmit={handleUpload}>
              <div className="form-group">
                <label htmlFor="product-select">Select Product</label>
                <select
                  id="product-select"
                  value={selectedProduct}
                  onChange={event => {
                    setSelectedProduct(event.target.value)
                    if (!event.target.value) setFiles([])
                  }}
                  required
                >
                  <option value="">Choose a product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="file-label">File Display Label</label>
                <input
                  id="file-label"
                  name="file_label"
                  value={form.file_label}
                  onChange={updateForm}
                  placeholder="e.g. Main Download - Full Version"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="product-file-input">Choose File</label>
                <input
                  id="product-file-input"
                  type="file"
                  onChange={event =>
                    setSelectedFile(event.target.files?.[0] || null)
                  }
                  required
                />
                <small>Maximum file size: 50 MB.</small>
                {selectedFile && (
                  <small>
                    Selected: {selectedFile.name} (
                    {formatSize(selectedFile.size)})
                  </small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="file-version">Version</label>
                <input
                  id="file-version"
                  name="version"
                  value={form.version}
                  onChange={updateForm}
                  placeholder="1.0.0"
                />
              </div>

              <div className="form-group">
                <label htmlFor="software-name">Required Software</label>
                <input
                  id="software-name"
                  name="software_name"
                  value={form.software_name}
                  onChange={updateForm}
                  placeholder="e.g. FL Studio"
                />
              </div>

              <div className="form-group">
                <label htmlFor="compatibility-notes">
                  Compatibility Notes
                </label>
                <textarea
                  id="compatibility-notes"
                  name="compatibility_notes"
                  value={form.compatibility_notes}
                  onChange={updateForm}
                  placeholder="Add supported versions or other requirements."
                  rows={3}
                />
              </div>

              <div className="form-group">
                <label htmlFor="display-order">Display Order</label>
                <input
                  id="display-order"
                  type="number"
                  name="display_order"
                  value={form.display_order}
                  onChange={updateForm}
                />
              </div>

              <div className="management-actions">
                <button type="submit" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Upload Product File'}
                </button>
              </div>
            </form>
          </section>

          <section className="management-list">
            <div className="management-heading">
              <h2>Uploaded Product Files</h2>
            </div>

            {!selectedProduct ? (
              <p>Select a product to view its files.</p>
            ) : files.length === 0 ? (
              <p>No files have been uploaded for this product yet.</p>
            ) : (
              files.map(file => (
                <article className="management-card" key={file.id}>
                  <div>
                    <h3>{file.file_label}</h3>
                    <p>Original filename: {file.file_name}</p>
                    <p>Version: {file.version}</p>
                    <p>Size: {formatSize(file.file_size_bytes)}</p>
                    {file.software_name && (
                      <p>Software: {file.software_name}</p>
                    )}
                    {file.compatibility_notes && (
                      <p>{file.compatibility_notes}</p>
                    )}
                    <p>Order: {file.display_order}</p>
                    <span className="status-badge">
                      {file.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="management-actions">
                    <button
                      type="button"
                      onClick={() => toggleActive(file)}
                    >
                      {file.is_active ? 'Deactivate' : 'Activate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteFile(file)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        </>
      )}
    </div>
  )
}
