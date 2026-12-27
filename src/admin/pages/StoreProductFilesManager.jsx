
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const BUCKET = 'digital-products'
const MAX_FILE_SIZE = 50 * 1024 * 1024

const EMPTY_FORM = {
  product_licence_ids: [],
  file_label: '',
  version: '1.0.0',
  software_name: '',
  compatibility_notes: '',
  display_order: 0,
}

function getOfferLabel(offer) {
  const licenceName =
    offer.store_licence_types?.name ||
    offer.store_licence_types?.code ||
    'Licence offer'
  const price = offer.is_quote_only
    ? 'quote only'
    : `${offer.currency} ${Number(offer.price).toLocaleString()}`

  return `${licenceName} - ${price} (${offer.id.slice(0, 8)})`
}

export default function StoreProductFilesManager() {
  const [products, setProducts] = useState([])
  const [files, setFiles] = useState([])
  const [productOffers, setProductOffers] = useState([])
  const [fileOfferSelections, setFileOfferSelections] = useState({})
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

    const [fileResult, offerResult, mappingResult] = await Promise.all([
      supabase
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
        .order('display_order', { ascending: true }),
      supabase
        .from('store_product_licences')
        .select('id, licence_type_id, price, currency, is_quote_only, is_active, store_licence_types(name, code)')
        .eq('product_id', productId)
        .order('created_at', { ascending: true }),
      supabase
        .from('store_product_licence_files')
        .select('product_file_id, product_licence_id')
        .eq('product_id', productId),
    ])

    if (fileResult.error || offerResult.error || mappingResult.error) {
      setError(
        fileResult.error?.message ||
          offerResult.error?.message ||
          mappingResult.error?.message ||
          'Unable to load product files and licence offers.'
      )
      return
    }

    const mappingRows = mappingResult.data || []
    const loadedFiles = (fileResult.data || []).map(file => ({
      ...file,
      package_offer_ids: mappingRows
        .filter(mapping => mapping.product_file_id === file.id)
        .map(mapping => mapping.product_licence_id),
    }))
    setFiles(loadedFiles)
    setProductOffers(offerResult.data || [])
    setFileOfferSelections(
      Object.fromEntries(
        loadedFiles.map(file => [file.id, file.package_offer_ids])
      )
    )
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

    if (
      form.product_licence_ids.length === 0 ||
      form.product_licence_ids.some(
        productLicenceId =>
          !productOffers.some(
            offer => offer.id === productLicenceId && offer.is_active
          )
      )
    ) {
      setError('Select at least one active licence offer for this file.')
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

    const { data: savedFile, error: insertError } = await supabase
      .from('store_product_files')
      .insert(record)
      .select('id')
      .single()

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

    const { error: mappingError } = await supabase
      .from('store_product_licence_files')
      .insert(
        form.product_licence_ids.map(productLicenceId => ({
          product_id: selectedProduct,
          product_licence_id: productLicenceId,
          product_file_id: savedFile.id,
        }))
      )

    if (mappingError) {
      setError(
        `The file was saved but its package mapping failed: ${mappingError.message}. It will remain unavailable until the mapping is corrected.`
      )
      await loadFiles(selectedProduct)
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

  async function saveFileOffers(file) {
    const selectedOfferIds = fileOfferSelections[file.id] || []
    const currentOfferIds = file.package_offer_ids || []
    const removedOfferIds = currentOfferIds.filter(
      offerId => !selectedOfferIds.includes(offerId)
    )
    const addedOfferIds = selectedOfferIds.filter(
      offerId => !currentOfferIds.includes(offerId)
    )

    if (
      selectedOfferIds.some(
        offerId => !productOffers.some(offer => offer.id === offerId)
      )
    ) {
      setError('Select only licence offers belonging to this product.')
      return
    }

    setError('')
    setSuccess('')

    if (removedOfferIds.length > 0) {
      const { error: deleteError } = await supabase
        .from('store_product_licence_files')
        .delete()
        .eq('product_id', selectedProduct)
        .eq('product_file_id', file.id)
        .in('product_licence_id', removedOfferIds)

      if (deleteError) {
        setError(deleteError.message)
        return
      }
    }

    if (addedOfferIds.length > 0) {
      const { error: insertError } = await supabase
        .from('store_product_licence_files')
        .insert(
          addedOfferIds.map(productLicenceId => ({
            product_id: selectedProduct,
            product_licence_id: productLicenceId,
            product_file_id: file.id,
          }))
        )

      if (insertError) {
        setError(
          `Some package mappings were not saved: ${insertError.message}. Missing mappings fail closed; review and save again.`
        )
        await loadFiles(selectedProduct)
        return
      }
    }

    setSuccess('File package mappings saved.')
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
          <p>
            Upload files and assign each one to the exact package offers it
            delivers.
          </p>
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
                    setFiles([])
                    setProductOffers([])
                    setFileOfferSelections({})
                    setForm(current => ({
                      ...current,
                      product_licence_ids: [],
                    }))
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
                <label htmlFor="product-licence-select">
                  Package / licence offers for this file
                </label>
                <select
                  id="product-licence-select"
                  multiple
                  value={form.product_licence_ids}
                  onChange={event =>
                    setForm(current => ({
                      ...current,
                      product_licence_ids: Array.from(
                        event.target.selectedOptions,
                        option => option.value
                      ),
                    }))
                  }
                  required
                >
                  {productOffers
                    .filter(offer => offer.is_active)
                    .map(offer => (
                      <option key={offer.id} value={offer.id}>
                        {getOfferLabel(offer)}
                      </option>
                    ))}
                </select>
                <small>
                  Select every offer that is intended to share this exact file.
                  Leave unrelated packages unchecked.
                </small>
                {!productOffers.some(offer => offer.is_active) &&
                  selectedProduct && (
                  <small>
                    Create an active pricing offer before uploading a package file.
                  </small>
                  )}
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
                <button
                  type="submit"
                  disabled={uploading || productOffers.every(offer => !offer.is_active)}
                >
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
                    <fieldset>
                      <legend>Assigned package / licence offers</legend>
                      {productOffers.map(offer => (
                        <label key={offer.id}>
                          <input
                            type="checkbox"
                            checked={(fileOfferSelections[file.id] || [])
                              .includes(offer.id)}
                            onChange={event =>
                              setFileOfferSelections(current => {
                                const selected = current[file.id] || []
                                const next = event.target.checked
                                  ? [...selected, offer.id]
                                  : selected.filter(id => id !== offer.id)

                                return { ...current, [file.id]: next }
                              })
                            }
                          />
                          {getOfferLabel(offer)}
                          {!offer.is_active ? ' (inactive)' : ''}
                        </label>
                      ))}
                      {productOffers.length === 0 && (
                        <p>No pricing offers are configured for this product.</p>
                      )}
                    </fieldset>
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
                      onClick={() => saveFileOffers(file)}
                      disabled={
                        (fileOfferSelections[file.id] || []).length ===
                          (file.package_offer_ids || []).length &&
                        (fileOfferSelections[file.id] || []).every(
                          offerId =>
                            (file.package_offer_ids || []).includes(offerId)
                        )
                      }
                    >
                      Save package mappings
                    </button>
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
