
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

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

  async function fetchReleases() {
    setLoading(true)

    const { data, error } = await supabase
      .from('music_releases')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setReleases(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchReleases()
  }, [])

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setReleaseType('single')
    setDescription('')
    setReleaseDate('')
    setStatus('draft')
  }

  function handleEdit(release) {
    setEditingId(release.id)
    setTitle(release.title)
    setReleaseType(release.release_type)
    setDescription(release.description || '')
    setReleaseDate(release.release_date || '')
    setStatus(release.status)

    setError('')
    setSuccess('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    const releaseData = {
      title: title.trim(),
      release_type: releaseType,
      description: description.trim() || null,
      release_date: releaseDate || null,
      status,
    }

    let result

    if (editingId) {
      result = await supabase
        .from('music_releases')
        .update(releaseData)
        .eq('id', editingId)
    } else {
      result = await supabase
        .from('music_releases')
        .insert(releaseData)
    }

    if (result.error) {
      setError(result.error.message)
    } else {
      setSuccess(
        editingId
          ? 'Music release updated successfully.'
          : 'Music release created successfully.'
      )

      resetForm()
      await fetchReleases()
    }

    setSaving(false)
  }

  async function handleDelete(release) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${release.title}"? This will also delete all tracks linked to this release. This action cannot be undone.`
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
    } else {
      setSuccess('Music release deleted successfully.')

      if (editingId === release.id) {
        resetForm()
      }

      await fetchReleases()
    }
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
