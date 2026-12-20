
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  uploadFile,
  getFileUrl,
  deleteFile
} from '../../lib/storage'

const BUCKET = 'behind-the-scenes'
const MAX_FILE_SIZE = 50 * 1024 * 1024

function MediaManager() {
  const [assets, setAssets] = useState([])
  const [collections, setCollections] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [category, setCategory] = useState('')
  const [collectionId, setCollectionId] = useState('')
  const [status, setStatus] = useState('draft')
  const [mediaFile, setMediaFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [existingPath, setExistingPath] = useState('')
  const [existingType, setExistingType] = useState('image')

  const [collectionTitle, setCollectionTitle] = useState('')
  const [collectionDescription, setCollectionDescription] = useState('')
  const [collectionStatus, setCollectionStatus] = useState('draft')
  const [collectionSaving, setCollectionSaving] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (!mediaFile) return

    const url = URL.createObjectURL(mediaFile)
    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [mediaFile])

  async function fetchData() {
    setLoading(true)

    try {
      const [
        { data: assetData, error: assetError },
        { data: collectionData, error: collectionError }
      ] = await Promise.all([
        supabase
          .from('media_assets')
          .select('*')
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: false }),

        supabase
          .from('media_collections')
          .select('*')
          .order('created_at', { ascending: false })
      ])

      if (assetError) throw assetError
      if (collectionError) throw collectionError

      const assetsWithUrls = await Promise.all(
        (assetData || []).map(async (asset) => {
          try {
            const mediaUrl = await getFileUrl(BUCKET, asset.file_path)

            return { ...asset, mediaUrl }
          } catch {
            return { ...asset, mediaUrl: null }
          }
        })
      )

      setAssets(assetsWithUrls)
      setCollections(collectionData || [])
    } catch (err) {
      setError(err.message || 'Unable to load media.')
    } finally {
      setLoading(false)
    }
  }

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setCaption('')
    setCategory('')
    setCollectionId('')
    setStatus('draft')
    setMediaFile(null)
    setPreviewUrl('')
    setExistingPath('')
    setExistingType('image')

    const input = document.getElementById('media-file')
    if (input) input.value = ''
  }

  function handleEdit(asset) {
    setEditingId(asset.id)
    setTitle(asset.title || '')
    setCaption(asset.caption || '')
    setCategory(asset.category || '')
    setCollectionId(asset.collection_id || '')
    setStatus(asset.status)
    setMediaFile(null)
    setPreviewUrl(asset.mediaUrl || '')
    setExistingPath(asset.file_path)
    setExistingType(asset.media_type)

    setError('')
    setSuccess('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')

    if (!isImage && !isVideo) {
      setError('Select a valid image or video file.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File size must not exceed 50 MB.')
      event.target.value = ''
      return
    }

    if (
      isImage &&
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
    ) {
      setError('Supported images: JPG, PNG, WebP and GIF.')
      event.target.value = ''
      return
    }

    if (
      isVideo &&
      !['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)
    ) {
      setError('Supported videos: MP4, WebM and MOV.')
      event.target.value = ''
      return
    }

    setError('')
    setSuccess('')
    setMediaFile(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!editingId && !mediaFile) {
      setError('Choose an image or video to upload.')
      return
    }

    if (!editingId && !title.trim()) {
      setError('Enter a media title.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    let newPath = null

    try {
      const existingAsset = assets.find(
        (asset) => asset.id === editingId
      )

      const mediaData = {
        title: title.trim(),
        caption: caption.trim() || null,
        category: category.trim() || null,
        collection_id: collectionId || null,
        status,
        updated_at: new Date().toISOString()
      }

      if (mediaFile) {
        const uploaded = await uploadFile(
          BUCKET,
          mediaFile,
          'media'
        )

        newPath = uploaded.path
        mediaData.file_path = newPath
        mediaData.media_type = mediaFile.type.startsWith('video/')
          ? 'video'
          : 'image'
      }

      if (editingId) {
        const { error: updateError } = await supabase
          .from('media_assets')
          .update(mediaData)
          .eq('id', editingId)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('media_assets')
          .insert({
            ...mediaData,
            file_path: newPath,
            media_type: mediaFile.type.startsWith('video/')
              ? 'video'
              : 'image'
          })

        if (insertError) throw insertError
      }

      if (
        editingId &&
        newPath &&
        existingAsset?.file_path
      ) {
        try {
          await deleteFile(BUCKET, existingAsset.file_path)
        } catch (cleanupError) {
          console.error('Old media cleanup failed:', cleanupError)
        }
      }

      resetForm()

      setSuccess(
        editingId
          ? 'Media updated successfully.'
          : 'Media uploaded successfully.'
      )

      await fetchData()
    } catch (err) {
      if (newPath) {
        try {
          await deleteFile(BUCKET, newPath)
        } catch (cleanupError) {
          console.error('New media cleanup failed:', cleanupError)
        }
      }

      setError(err.message || 'Unable to save media.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(asset) {
    const confirmed = window.confirm(
      `Delete "${asset.title}"? This cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('media_assets')
      .delete()
      .eq('id', asset.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    try {
      await deleteFile(BUCKET, asset.file_path)

      if (asset.thumbnail_path) {
        await deleteFile(BUCKET, asset.thumbnail_path)
      }
    } catch (cleanupError) {
      console.error('Media file cleanup failed:', cleanupError)
    }

    if (editingId === asset.id) resetForm()

    setSuccess('Media deleted successfully.')
    await fetchData()
  }

  async function handleCollectionSubmit(event) {
    event.preventDefault()

    if (!collectionTitle.trim()) {
      setError('Enter a collection title.')
      return
    }

    setCollectionSaving(true)
    setError('')
    setSuccess('')

    try {
      const { error: insertError } = await supabase
        .from('media_collections')
        .insert({
          title: collectionTitle.trim(),
          description: collectionDescription.trim() || null,
          status: collectionStatus
        })

      if (insertError) throw insertError

      setCollectionTitle('')
      setCollectionDescription('')
      setCollectionStatus('draft')

      setSuccess('Collection created successfully.')
      await fetchData()
    } catch (err) {
      setError(err.message || 'Unable to create collection.')
    } finally {
      setCollectionSaving(false)
    }
  }

  async function handleCollectionStatus(collection) {
    setError('')
    setSuccess('')

    const nextStatus = collection.status === 'published'
      ? 'draft'
      : 'published'

    const { error: updateError } = await supabase
      .from('media_collections')
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', collection.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess(`Collection moved to ${nextStatus}.`)
    await fetchData()
  }

  async function handleCollectionDelete(collection) {
    const confirmed = window.confirm(
      `Delete collection "${collection.title}"? Its media items will remain, but become unassigned.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('media_collections')
      .delete()
      .eq('id', collection.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    if (collectionId === collection.id) {
      setCollectionId('')
    }

    setSuccess('Collection deleted successfully.')
    await fetchData()
  }

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Media Manager</h1>
        <p>
          Upload, organise and publish your studio photos,
          videos and behind-the-scenes content.
        </p>
      </header>

      {error && (
        <div role="alert" style={{
          padding: '12px 16px',
          margin: '16px 0',
          borderRadius: '6px',
          background: '#fee2e2',
          color: '#991b1b'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div role="status" style={{
          padding: '12px 16px',
          margin: '16px 0',
          borderRadius: '6px',
          background: '#dcfce7',
          color: '#166534',
          fontWeight: '600'
        }}>
          {success}
        </div>
      )}

      <section className="dashboard-overview">
        <h2>{editingId ? 'Edit Media' : 'Upload New Media'}</h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="media-title">Title</label>
            <input
              id="media-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter a media title"
              required
            />
          </div>

          <div>
            <label htmlFor="media-caption">Description / Caption</label>
            <textarea
              id="media-caption"
              rows="4"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Tell the story behind this moment"
            />
          </div>

          <div>
            <label htmlFor="media-category">Category</label>
            <input
              id="media-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="e.g. Studio Diaries, Live & Performance"
            />
          </div>

          <div>
            <label htmlFor="media-collection">Collection</label>
            <select
              id="media-collection"
              value={collectionId}
              onChange={(event) => setCollectionId(event.target.value)}
            >
              <option value="">No collection</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="media-status">Publishing status</label>
            <select
              id="media-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="media-file">
              {editingId ? 'Replace media file (optional)' : 'Image or video file'}
            </label>
            <input
              id="media-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              onChange={handleFileChange}
              required={!editingId}
            />
            <p>Maximum file size: 50 MB.</p>
          </div>

          {previewUrl && (
            <div>
              <p>{mediaFile ? 'Selected file preview' : 'Current media'}</p>

              {(mediaFile?.type.startsWith('video/') ||
                (!mediaFile && existingType === 'video')) ? (
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  style={{ width: '100%', maxWidth: '420px' }}
                />
              ) : (
                <img
                  src={previewUrl}
                  alt="Media preview"
                  style={{
                    width: '100%',
                    maxWidth: '260px',
                    borderRadius: '8px',
                    objectFit: 'cover'
                  }}
                />
              )}
            </div>
          )}

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Update Media'
                : 'Upload Media'}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel Editing
            </button>
          )}
        </form>
      </section>

      <section className="dashboard-overview">
        <h2>Create Collection</h2>

        <form onSubmit={handleCollectionSubmit}>
          <div>
            <label htmlFor="collection-title">Collection title</label>
            <input
              id="collection-title"
              value={collectionTitle}
              onChange={(event) => setCollectionTitle(event.target.value)}
              placeholder="e.g. Studio Diaries"
              required
            />
          </div>

          <div>
            <label htmlFor="collection-description">Description</label>
            <textarea
              id="collection-description"
              rows="3"
              value={collectionDescription}
              onChange={(event) => setCollectionDescription(event.target.value)}
              placeholder="Describe this collection"
            />
          </div>

          <div>
            <label htmlFor="collection-status">Status</label>
            <select
              id="collection-status"
              value={collectionStatus}
              onChange={(event) => setCollectionStatus(event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          <button type="submit" disabled={collectionSaving}>
            {collectionSaving ? 'Creating...' : 'Create Collection'}
          </button>
        </form>

        <h3>Existing Collections</h3>

        {collections.length === 0 && <p>No collections created yet.</p>}

        {collections.map((collection) => (
          <article key={collection.id}>
            <h4>{collection.title}</h4>
            <p>{collection.description || 'No description'}</p>
            <p>Status: {collection.status}</p>

            <button
              type="button"
              onClick={() => handleCollectionStatus(collection)}
            >
              {collection.status === 'published'
                ? 'Move to Draft'
                : 'Publish Collection'}
            </button>

            <button
              type="button"
              onClick={() => handleCollectionDelete(collection)}
            >
              Delete Collection
            </button>
          </article>
        ))}
      </section>

      <section className="dashboard-overview">
        <h2>Your Media Library</h2>

        {loading && <p>Loading media...</p>}

        {!loading && assets.length === 0 && (
          <p>No media records found yet.</p>
        )}

        {!loading && assets.length > 0 && (
          <>
            <p>Total media items: {assets.length}</p>

            {assets.map((asset) => (
              <article key={asset.id}>
                {asset.mediaUrl && (
                  asset.media_type === 'video' ? (
                    <video
                      src={asset.mediaUrl}
                      controls
                      preload="metadata"
                      playsInline
                      style={{ width: '100%', maxWidth: '320px' }}
                    />
                  ) : (
                    <img
                      src={asset.mediaUrl}
                      alt={asset.title || 'Media'}
                      style={{
                        width: '100%',
                        maxWidth: '220px',
                        borderRadius: '8px'
                      }}
                    />
                  )
                )}

                <h3>{asset.title}</h3>
                <p>Type: {asset.media_type}</p>
                <p>Category: {asset.category || 'Uncategorised'}</p>
                <p>
                  Collection:{' '}
                  {collections.find((item) => item.id === asset.collection_id)?.title ||
                    'None'}
                </p>
                <p>Status: {asset.status}</p>

                {!asset.mediaUrl && (
                  <p role="alert">Media preview unavailable.</p>
                )}

                <button
                  type="button"
                  onClick={() => handleEdit(asset)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(asset)}
                >
                  Delete
                </button>
              </article>
            ))}
          </>
        )}
      </section>
    </main>
  )
}

export default MediaManager
