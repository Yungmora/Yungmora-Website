
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  uploadFile,
  getFileUrl,
  deleteFile
} from '../../lib/storage'

function MusicManager() {
  const [releases, setReleases] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [releaseType, setReleaseType] = useState('single')
  const [description, setDescription] = useState('')
  const [releaseDate, setReleaseDate] = useState('')
  const [status, setStatus] = useState('draft')

  const [artworkFile, setArtworkFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  useEffect(() => {
    fetchReleases()
  }, [])

  useEffect(() => {
    if (!artworkFile) return

    const url = URL.createObjectURL(artworkFile)
    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [artworkFile])

  async function fetchReleases() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('music_releases')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
      setReleases([])
    } else {
      const releasesWithArtwork = await Promise.all(
        (data || []).map(async (release) => {
          if (!release.cover_image) return release

          try {
            const artworkUrl = await getFileUrl(
              'music-artwork',
              release.cover_image
            )

            return { ...release, artworkUrl }
          } catch {
            return { ...release, artworkUrl: null }
          }
        })
      )

      setReleases(releasesWithArtwork)
    }

    setLoading(false)
  }

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setReleaseType('single')
    setDescription('')
    setReleaseDate('')
    setStatus('draft')
    setArtworkFile(null)
    setPreviewUrl('')

    const fileInput = document.getElementById('release-artwork')
    if (fileInput) fileInput.value = ''
  }

  function handleEdit(release) {
    setEditingId(release.id)
    setTitle(release.title)
    setReleaseType(release.release_type)
    setDescription(release.description || '')
    setReleaseDate(release.release_date || '')
    setStatus(release.status)
    setArtworkFile(null)
    setPreviewUrl(release.artworkUrl || '')

    setError('')
    setSuccess('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function handleArtworkChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPG, PNG or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Artwork must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    const image = new Image()
    const imageUrl = URL.createObjectURL(file)

    image.onload = () => {
      URL.revokeObjectURL(imageUrl)

      if (image.width !== 3000 || image.height !== 3000) {
        setError(
          `Artwork must be exactly 3000 × 3000 pixels. Your image is ${image.width} × ${image.height}.`
        )
        event.target.value = ''
        return
      }

      setError('')
      setArtworkFile(file)
    }

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl)
      setError('Unable to read this image. Please select another.')
      event.target.value = ''
    }

    image.src = imageUrl
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    let releaseId = editingId
    let oldArtworkPath = null
    let newArtworkPath = null

    const releaseData = {
      title: title.trim(),
      release_type: releaseType,
      description: description.trim() || null,
      release_date: releaseDate || null,
      status,
    }

    try {
      if (editingId) {
        const existingRelease = releases.find(
          (release) => release.id === editingId
        )

        oldArtworkPath = existingRelease?.cover_image || null

        const { error } = await supabase
          .from('music_releases')
          .update(releaseData)
          .eq('id', editingId)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('music_releases')
          .insert(releaseData)
          .select()
          .single()

        if (error) throw error

        releaseId = data.id
      }

      if (artworkFile) {
        const uploadedFile = await uploadFile(
          'music-artwork',
          artworkFile,
          `releases/${releaseId}`
        )

        newArtworkPath = uploadedFile.path

        const { error } = await supabase
          .from('music_releases')
          .update({ cover_image: newArtworkPath })
          .eq('id', releaseId)

        if (error) {
          try {
            await deleteFile('music-artwork', newArtworkPath)
          } catch (cleanupError) {
            console.error('New artwork cleanup failed:', cleanupError)
          }

          throw error
        }

        if (oldArtworkPath) {
          try {
            await deleteFile('music-artwork', oldArtworkPath)
          } catch (cleanupError) {
            console.error('Old artwork cleanup failed:', cleanupError)
          }
        }
      }

      setSuccess(
        editingId
          ? 'Music release updated successfully.'
          : 'Music release created successfully.'
      )

      resetForm()
      await fetchReleases()

    } catch (err) {
      setError(err.message || 'Unable to save the music release.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(release) {
    const confirmed = window.confirm(
      `Delete "${release.title}"? All its tracks will also be deleted. This cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error } = await supabase
      .from('music_releases')
      .delete()
      .eq('id', release.id)

    if (error) {
      setError(error.message)
      return
    }

    if (release.cover_image) {
      try {
        await deleteFile('music-artwork', release.cover_image)
      } catch (cleanupError) {
        console.error('Artwork cleanup failed:', cleanupError)
      }
    }

    if (editingId === release.id) {
      resetForm()
    }

    setSuccess('Music release deleted successfully.')
    await fetchReleases()
  }

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Music Manager</h1>
        <p>Manage your releases, tracks and music catalogue.</p>
      </header>

      <section className="dashboard-overview">
        <h2>
          {editingId ? 'Edit Music Release' : 'Create Music Release'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="release-title">Release title</label>
            <input
              id="release-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter release title"
              required
            />
          </div>

          <div>
            <label htmlFor="release-type">Release type</label>
            <select
              id="release-type"
              value={releaseType}
              onChange={(event) => setReleaseType(event.target.value)}
            >
              <option value="single">Single</option>
              <option value="ep">EP</option>
              <option value="album">Album</option>
              <option value="instrumental">Instrumental</option>
            </select>
          </div>

          <div>
            <label htmlFor="release-description">Description</label>
            <textarea
              id="release-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe this release"
              rows="4"
            />
          </div>

          <div>
            <label htmlFor="release-date">Release date</label>
            <input
              id="release-date"
              type="date"
              value={releaseDate}
              onChange={(event) => setReleaseDate(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="release-status">Publishing status</label>
            <select
              id="release-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="release-artwork">Cover artwork</label>
            <input
              id="release-artwork"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleArtworkChange}
            />

            <p>
              Required size: 3000 × 3000 pixels (square).
              Maximum file size: 5 MB.
            </p>
          </div>

          {previewUrl && (
            <div>
              <p>Artwork preview</p>
              <img
                src={previewUrl}
                alt="Release artwork preview"
                style={{
                  width: '180px',
                  height: '180px',
                  objectFit: 'cover',
                  borderRadius: '8px',
                }}
              />
            </div>
          )}

          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Update Release'
                : 'Create Release'}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel Editing
            </button>
          )}
        </form>
      </section>

      <section className="dashboard-overview">
        <h2>Your Music Releases</h2>

        {loading && <p>Loading releases...</p>}

        {!loading && releases.length === 0 && (
          <p>No music releases found. Create your first release above.</p>
        )}

        {!loading && releases.length > 0 && (
          <div>
            <p>Total releases: {releases.length}</p>

            {releases.map((release) => (
              <article key={release.id}>
                {release.artworkUrl && (
                  <img
                    src={release.artworkUrl}
                    alt={`${release.title} cover artwork`}
                    style={{
                      width: '140px',
                      height: '140px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                    }}
                  />
                )}

                <h3>{release.title}</h3>
                <p>Type: {release.release_type}</p>
                <p>Status: {release.status}</p>
                <p>
                  Release date: {release.release_date || 'Not specified'}
                </p>

                <button
                  type="button"
                  onClick={() => handleEdit(release)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(release)}
                >
                  Delete
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default MusicManager
