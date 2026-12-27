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

  // Release form
  const [title, setTitle] = useState('')
  const [releaseType, setReleaseType] = useState('single')
  const [description, setDescription] = useState('')
  const [releaseDate, setReleaseDate] = useState('')
  const [purchasePrice, setPurchasePrice] = useState('')
  const [currency, setCurrency] = useState('NGN')
  const [status, setStatus] = useState('draft')
  const [artworkFile, setArtworkFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  // Track manager
  const [selectedReleaseId, setSelectedReleaseId] = useState('')
  const [tracks, setTracks] = useState([])
  const [tracksLoading, setTracksLoading] = useState(false)
  const [trackSaving, setTrackSaving] = useState(false)
  const [trackEditingId, setTrackEditingId] = useState(null)
  const [trackTitle, setTrackTitle] = useState('')
  const [trackNumber, setTrackNumber] = useState('1')
  const [trackDuration, setTrackDuration] = useState('')
  const [trackStatus, setTrackStatus] = useState('draft')
  const [isInstrumental, setIsInstrumental] = useState(false)
  const [streamingLinksText, setStreamingLinksText] = useState('{}')
  const [audioFile, setAudioFile] = useState(null)
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('')

  useEffect(() => {
    fetchReleases()
  }, [])

  useEffect(
    () => () => {
      if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl]
  )

  useEffect(
    () => () => {
      if (audioPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioPreviewUrl)
      }
    },
    [audioPreviewUrl]
  )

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

  async function fetchTracks(releaseId) {
    if (!releaseId) {
      setTracks([])
      return
    }

    setTracksLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('music_tracks')
      .select('*')
      .eq('release_id', releaseId)
      .order('track_number', { ascending: true })

    if (error) {
      setError(error.message)
      setTracks([])
      setTracksLoading(false)
      return
    }

    const tracksWithAudio = await Promise.all(
      (data || []).map(async (track) => {
        let audioUrl = null

        if (track.audio_file) {
          try {
            audioUrl = await getFileUrl('music-audio', track.audio_file)
          } catch {
            audioUrl = null
          }
        }

        const { count: playCount, error: playCountError } = await supabase
          .from('site_analytics_events')
          .select('id', { count: 'exact', head: true })
          .eq('event_type', 'music_play')
          .eq('content_id', track.id)
          .eq('is_test', false)
          .eq('is_owner', false)

        if (playCountError) {
          console.error(
            `Unable to load play count for ${track.title}:`,
            playCountError
          )
        }

        return {
          ...track,
          audioUrl,
          playCount: playCountError ? null : playCount ?? 0,
        }
      })
    )

    setTracks(tracksWithAudio)
    if (tracksWithAudio.some((track) => track.playCount === null)) {
      setError(
        'Some track play counts could not be loaded. Check analytics permissions and refresh.'
      )
    }
    setTracksLoading(false)
  }

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setReleaseType('single')
    setDescription('')
    setReleaseDate('')
    setPurchasePrice('')
    setCurrency('NGN')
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
    setPurchasePrice(
      release.purchase_price == null ? '' : String(release.purchase_price)
    )
    setCurrency(release.currency || 'NGN')
    setStatus(release.status)
    setArtworkFile(null)
    setPreviewUrl(release.artworkUrl || '')

    setError('')
    setSuccess('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  function handleArtworkChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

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
      setPreviewUrl(URL.createObjectURL(file))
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

    const parsedPurchasePrice =
      purchasePrice.trim() === '' ? null : Number(purchasePrice)

    if (
      parsedPurchasePrice !== null &&
      (!Number.isFinite(parsedPurchasePrice) || parsedPurchasePrice < 0)
    ) {
      setError('Price must be a valid amount greater than or equal to zero, or left blank.')
      setSaving(false)
      return
    }

    const releaseData = {
      title: title.trim(),
      release_type: releaseType,
      description: description.trim() || null,
      release_date: releaseDate || null,
      purchase_price: parsedPurchasePrice,
      currency,
      status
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

        const newArtworkPath = uploadedFile.path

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

    // Capture audio paths before the database cascade deletes the tracks.
    const { data: releaseTracks, error: tracksError } = await supabase
      .from('music_tracks')
      .select('audio_file')
      .eq('release_id', release.id)

    if (tracksError) {
      setError(tracksError.message)
      return
    }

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

    for (const track of releaseTracks || []) {
      if (!track.audio_file) continue

      try {
        await deleteFile('music-audio', track.audio_file)
      } catch (cleanupError) {
        console.error('Track audio cleanup failed:', cleanupError)
      }
    }

    if (editingId === release.id) resetForm()

    if (selectedReleaseId === release.id) {
      setSelectedReleaseId('')
      setTracks([])
      resetTrackForm()
    }

    setSuccess('Music release deleted successfully.')
    await fetchReleases()
  }

  function resetTrackForm() {
    setTrackEditingId(null)
    setTrackTitle('')
    setTrackNumber(
      String(
        tracks.length > 0
          ? Math.max(...tracks.map((track) => track.track_number || 0)) + 1
          : 1
      )
    )
    setTrackDuration('')
    setTrackStatus('draft')
    setIsInstrumental(false)
    setStreamingLinksText('{}')
    setAudioFile(null)
    setAudioPreviewUrl('')

    const fileInput = document.getElementById('track-audio')
    if (fileInput) fileInput.value = ''
  }

  async function openTrackManager(release) {
    setSelectedReleaseId(release.id)
    setError('')
    setSuccess('')
    setTrackEditingId(null)
    setTrackTitle('')
    setTrackDuration('')
    setTrackStatus('draft')
    setIsInstrumental(false)
    setStreamingLinksText('{}')
    setAudioFile(null)
    setAudioPreviewUrl('')

    const { data, error } = await supabase
      .from('music_tracks')
      .select('track_number')
      .eq('release_id', release.id)

    if (error) {
      setError(error.message)
      setTrackNumber('1')
    } else {
      const highestNumber = Math.max(
        0,
        ...(data || []).map((track) => track.track_number || 0)
      )
      setTrackNumber(String(highestNumber + 1))
    }

    await fetchTracks(release.id)
    document.getElementById('track-manager')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  function handleTrackEdit(track) {
    setTrackEditingId(track.id)
    setTrackTitle(track.title)
    setTrackNumber(String(track.track_number))
    setTrackDuration(
      track.duration_seconds == null ? '' : String(track.duration_seconds)
    )
    setTrackStatus(track.status)
    setIsInstrumental(track.is_instrumental)
    setStreamingLinksText(
      JSON.stringify(track.streaming_links || {}, null, 2)
    )
    setAudioFile(null)
    setAudioPreviewUrl(track.audioUrl || '')
    setError('')
    setSuccess('')
  }

  function handleAudioChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('audio/')) {
      setError('Please select a valid audio file.')
      event.target.value = ''
      return
    }

    setError('')
    setAudioFile(file)
    setAudioPreviewUrl(URL.createObjectURL(file))
  }

  async function handleTrackSubmit(event) {
    event.preventDefault()

    if (!selectedReleaseId) {
      setError('Select a release before adding a track.')
      return
    }

    let parsedStreamingLinks

    try {
      parsedStreamingLinks = JSON.parse(streamingLinksText || '{}')

      if (
        parsedStreamingLinks === null ||
        Array.isArray(parsedStreamingLinks) ||
        typeof parsedStreamingLinks !== 'object'
      ) {
        throw new Error('Streaming links must be a JSON object.')
      }
    } catch {
      setError(
        'Streaming links must be valid JSON. Use {} if there are no links.'
      )
      return
    }

    const parsedTrackNumber = Number(trackNumber)
    const parsedDuration =
      trackDuration.trim() === '' ? null : Number(trackDuration)

    if (!Number.isInteger(parsedTrackNumber) || parsedTrackNumber < 1) {
      setError('Track number must be a whole number greater than zero.')
      return
    }

    if (
      parsedDuration !== null &&
      (!Number.isInteger(parsedDuration) || parsedDuration < 0)
    ) {
      setError('Duration must be a whole number of seconds, or left blank.')
      return
    }

    setTrackSaving(true)
    setError('')
    setSuccess('')

    let trackId = trackEditingId
    let oldAudioPath = null

    const trackData = {
      release_id: selectedReleaseId,
      title: trackTitle.trim(),
      track_number: parsedTrackNumber,
      duration_seconds: parsedDuration,
      status: trackStatus,
      is_instrumental: isInstrumental,
      streaming_links: parsedStreamingLinks
    }

    try {
      if (trackEditingId) {
        const existingTrack = tracks.find(
          (track) => track.id === trackEditingId
        )
        oldAudioPath = existingTrack?.audio_file || null

        const { error } = await supabase
          .from('music_tracks')
          .update(trackData)
          .eq('id', trackEditingId)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('music_tracks')
          .insert(trackData)
          .select()
          .single()

        if (error) throw error
        trackId = data.id
      }

      if (audioFile) {
        const uploadedFile = await uploadFile(
          'music-audio',
          audioFile,
          `tracks/${selectedReleaseId}/${trackId}`
        )

        const newAudioPath = uploadedFile.path

        const { error } = await supabase
          .from('music_tracks')
          .update({ audio_file: newAudioPath })
          .eq('id', trackId)

        if (error) {
          try {
            await deleteFile('music-audio', newAudioPath)
          } catch (cleanupError) {
            console.error('New audio cleanup failed:', cleanupError)
          }

          throw error
        }

        if (oldAudioPath) {
          try {
            await deleteFile('music-audio', oldAudioPath)
          } catch (cleanupError) {
            console.error('Old audio cleanup failed:', cleanupError)
          }
        }
      }

      setSuccess(
        trackEditingId
          ? 'Track updated successfully.'
          : 'Track added successfully.'
      )

      resetTrackForm()
      await fetchTracks(selectedReleaseId)
    } catch (err) {
      setError(err.message || 'Unable to save the track.')
    } finally {
      setTrackSaving(false)
    }
  }

  async function handleTrackDelete(track) {
    const confirmed = window.confirm(
      `Delete "${track.title}" from this release? This cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    const { error } = await supabase
      .from('music_tracks')
      .delete()
      .eq('id', track.id)

    if (error) {
      setError(error.message)
      return
    }

    if (track.audio_file) {
      try {
        await deleteFile('music-audio', track.audio_file)
      } catch (cleanupError) {
        console.error('Track audio cleanup failed:', cleanupError)
      }
    }

    if (trackEditingId === track.id) resetTrackForm()

    setSuccess('Track deleted successfully.')
    await fetchTracks(selectedReleaseId)
  }

  const selectedRelease = releases.find(
    (release) => release.id === selectedReleaseId
  )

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
            <label htmlFor="release-price">Price (optional)</label>
            <input
              id="release-price"
              type="number"
              min="0"
              step="0.01"
              value={purchasePrice}
              onChange={(event) => setPurchasePrice(event.target.value)}
              placeholder="Leave blank if not for sale"
            />
            <p>Leave this empty until you have confirmed the selling price.</p>
          </div>

          <div>
            <label htmlFor="release-currency">Price currency</label>
            <select
              id="release-currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              <option value="NGN">NGN — Nigerian Naira</option>
              <option value="USD">USD — US Dollar</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="EUR">EUR — Euro</option>
            </select>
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
                  borderRadius: '8px'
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
                      borderRadius: '8px'
                    }}
                  />
                )}

                <h3>{release.title}</h3>
                <p>Type: {release.release_type}</p>
                <p>Status: {release.status}</p>
                <p>
                  Price:{' '}
                  {release.purchase_price == null
                    ? 'Not set'
                    : `${release.currency || 'NGN'} ${Number(
                        release.purchase_price
                      ).toLocaleString()}`}
                </p>
                <p>
                  Release date: {release.release_date || 'Not specified'}
                </p>

                <button
                  type="button"
                  onClick={() => openTrackManager(release)}
                >
                  Manage Tracks
                </button>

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

      {selectedRelease && (
        <section className="dashboard-overview" id="track-manager">
          <h2>Track Manager</h2>
          <p>
            Managing tracks for: <strong>{selectedRelease.title}</strong>
          </p>

          <form onSubmit={handleTrackSubmit}>
            <div>
              <label htmlFor="track-title">Track title</label>
              <input
                id="track-title"
                type="text"
                value={trackTitle}
                onChange={(event) => setTrackTitle(event.target.value)}
                placeholder="Enter track title"
                required
              />
            </div>

            <div>
              <label htmlFor="track-number">Track number</label>
              <input
                id="track-number"
                type="number"
                min="1"
                step="1"
                value={trackNumber}
                onChange={(event) => setTrackNumber(event.target.value)}
                required
              />
              <p>Change this number to reorder tracks.</p>
            </div>

            <div>
              <label htmlFor="track-duration">
                Duration in seconds (optional)
              </label>
              <input
                id="track-duration"
                type="number"
                min="0"
                step="1"
                value={trackDuration}
                onChange={(event) => setTrackDuration(event.target.value)}
                placeholder="e.g. 210"
              />
            </div>

            <div>
              <label htmlFor="track-status">Track status</label>
              <select
                id="track-status"
                value={trackStatus}
                onChange={(event) => setTrackStatus(event.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label>
                <input
                  type="checkbox"
                  checked={isInstrumental}
                  onChange={(event) =>
                    setIsInstrumental(event.target.checked)
                  }
                />
                This is an instrumental track
              </label>
            </div>

            <div>
              <label htmlFor="track-audio">Audio file (optional)</label>
              <input
                id="track-audio"
                type="file"
                accept="audio/*"
                onChange={handleAudioChange}
              />
              <p>
                Audio is uploaded to the private music-audio bucket.
                Only authorised admins can access these files.
              </p>
            </div>

            {audioPreviewUrl && (
              <div>
                <p>
                  {audioFile ? 'Selected audio preview' : 'Current audio'}
                </p>
                <audio controls src={audioPreviewUrl}>
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}

            <div>
              <label htmlFor="streaming-links">
                Streaming links (JSON)
              </label>
              <textarea
                id="streaming-links"
                rows="6"
                value={streamingLinksText}
                onChange={(event) =>
                  setStreamingLinksText(event.target.value)
                }
                spellCheck="false"
              />
              <p>
                Example: {'{"spotify":"https://...","apple_music":"https://..."}'}
              </p>
            </div>

            {error && <p role="alert">{error}</p>}
            {success && <p role="status">{success}</p>}

            <button type="submit" disabled={trackSaving}>
              {trackSaving
                ? 'Saving Track...'
                : trackEditingId
                  ? 'Update Track'
                  : 'Add Track'}
            </button>

            {trackEditingId && (
              <button type="button" onClick={resetTrackForm}>
                Cancel Track Editing
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedReleaseId('')
                setTracks([])
                resetTrackForm()
              }}
            >
              Close Track Manager
            </button>
          </form>

          <div>
            <h3>Tracks in this release</h3>

            {tracksLoading && <p>Loading tracks...</p>}

            {!tracksLoading && tracks.length === 0 && (
              <p>No tracks have been added to this release yet.</p>
            )}

            {!tracksLoading && tracks.length > 0 && (
              <div>
                <p>Total tracks: {tracks.length}</p>

                {tracks.map((track) => (
                  <article key={track.id}>
                    <h4>
                      {track.track_number}. {track.title}
                    </h4>
                    <p>
                      Type: {track.is_instrumental ? 'Instrumental' : 'Vocal'}
                    </p>
                    <p>Status: {track.status}</p>
                    <p>
                      Qualified public plays (all time):{' '}
                      {track.playCount === null
                        ? 'Unavailable'
                        : track.playCount.toLocaleString()}
                    </p>
                    <p>
                      Duration:{' '}
                      {track.duration_seconds == null
                        ? 'Not specified'
                        : `${Math.floor(track.duration_seconds / 60)}:${String(
                            track.duration_seconds % 60
                          ).padStart(2, '0')}`}
                    </p>

                    {track.audioUrl && (
                      <audio controls src={track.audioUrl}>
                        Your browser does not support audio playback.
                      </audio>
                    )}

                    {track.audio_file && !track.audioUrl && (
                      <p>Audio file exists, but its preview URL could not be generated.</p>
                    )}

                    <button
                      type="button"
                      onClick={() => handleTrackEdit(track)}
                    >
                      Edit Track
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTrackDelete(track)}
                    >
                      Delete Track
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  )
}

export default MusicManager