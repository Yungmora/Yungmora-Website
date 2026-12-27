
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'

const DATE_FILTERS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
]

function getDateFromFilter(filter) {
  if (filter === 'all') return null

  const date = new Date()
  date.setHours(0, 0, 0, 0)

  if (filter === '7d') date.setDate(date.getDate() - 6)
  if (filter === '30d') date.setDate(date.getDate() - 29)

  return date.toISOString()
}

async function fetchAnalytics(dateFilter) {
  const startDate = getDateFromFilter(dateFilter)
  const allEvents = []
  const batchSize = 1000
  let offset = 0
  let hasMore = true

  while (hasMore) {
    let query = supabase
      .from('site_analytics_events')
      .select(
        'id, event_type, visitor_id, session_id, page_path, content_id, content_title, occurred_at, is_test, is_owner'
      )
      .eq('is_test', false)
      .order('occurred_at', { ascending: false })
      .range(offset, offset + batchSize - 1)

    if (startDate) query = query.gte('occurred_at', startDate)

    const { data, error } = await query
    if (error) throw error

    allEvents.push(...(data || []))
    hasMore = data?.length === batchSize
    offset += batchSize
  }

  return {
    publicEvents: allEvents.filter((event) => event.is_owner !== true),
    ownerEvents: allEvents.filter((event) => event.is_owner === true),
  }
}

function formatDate(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function getLocalDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getTrendData(events, filter) {
  const now = new Date()
  const buckets = []

  if (filter === 'today') {
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)

    for (let hour = 0; hour < 24; hour += 1) {
      const date = new Date(start)
      date.setHours(hour)

      buckets.push({
        key: `${getLocalDateKey(date)}-${hour}`,
        label: date.toLocaleString('en-NG', {
          hour: 'numeric',
          hour12: true,
        }).replace(' ', ''),
        pageViews: 0,
        musicPlays: 0,
        visitors: new Set(),
      })
    }
  } else if (filter === '7d' || filter === '30d') {
    const days = filter === '7d' ? 7 : 30
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - days + 1)

    for (let i = 0; i < days; i += 1) {
      const date = new Date(start)
      date.setDate(start.getDate() + i)

      buckets.push({
        key: getLocalDateKey(date),
        label: date.toLocaleDateString('en-NG', {
          day: 'numeric',
          month: 'short',
        }),
        pageViews: 0,
        musicPlays: 0,
        visitors: new Set(),
      })
    }
  } else {
    const months = new Map()

    events.forEach((event) => {
      const date = new Date(event.occurred_at)
      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`

      months.set(key, date)
    })

    if (months.size === 0) return []

    const first = new Date(
      Math.min(...[...months.values()].map((date) => date.getTime()))
    )
    const start = new Date(first.getFullYear(), first.getMonth(), 1)
    const end = new Date(now.getFullYear(), now.getMonth(), 1)

    while (start <= end) {
      const key = `${start.getFullYear()}-${String(
        start.getMonth() + 1
      ).padStart(2, '0')}`

      buckets.push({
        key,
        label: start.toLocaleDateString('en-NG', {
          month: 'short',
          year: '2-digit',
        }),
        pageViews: 0,
        musicPlays: 0,
        visitors: new Set(),
      })

      start.setMonth(start.getMonth() + 1)
    }
  }

  const bucketMap = new Map(
    buckets.map((bucket, index) => [bucket.key, index])
  )

  events.forEach((event) => {
    const date = new Date(event.occurred_at)
    let key

    if (filter === 'today') {
      key = `${getLocalDateKey(date)}-${date.getHours()}`
    } else if (filter === 'all') {
      key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`
    } else {
      key = getLocalDateKey(date)
    }

    const index = bucketMap.get(key)
    if (index === undefined) return

    const bucket = buckets[index]

    if (event.event_type === 'page_view') {
      bucket.pageViews += 1
      bucket.visitors.add(event.visitor_id)
    }

    if (event.event_type === 'music_play') {
      bucket.musicPlays += 1
    }
  })

  return buckets.map((bucket) => ({
    ...bucket,
    visitors: bucket.visitors.size,
  }))
}

function TrendChart({ title, data, dataKey, colorClass }) {
  const maxValue = Math.max(
    1,
    ...data.map((item) => item[dataKey])
  )

  return (
    <article className="analytics-trend-card">
      <h3>{title}</h3>

      {data.length === 0 ? (
        <p>No data available for this period yet.</p>
      ) : (
        <div className="analytics-chart-scroll">
          <div
            className="analytics-bar-chart"
            style={{
              gridTemplateColumns: `repeat(${data.length}, minmax(28px, 1fr))`,
            }}
          >
            {data.map((item) => {
              const value = item[dataKey]
              const height = value > 0
                ? Math.max(4, (value / maxValue) * 100)
                : 0

              return (
                <div
                  className="analytics-bar-column"
                  key={item.key}
                  title={`${item.label}: ${value.toLocaleString()}`}
                >
                  <span className="analytics-bar-value">
                    {value > 0 ? value.toLocaleString() : ''}
                  </span>

                  <div className="analytics-bar-track">
                    <div
                      className={`analytics-bar ${colorClass}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>

                  <span className="analytics-bar-label">
                    {item.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </article>
  )
}

function Dashboard() {
  const [dateFilter, setDateFilter] = useState('7d')
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [events, setEvents] = useState([])
  const [ownerEvents, setOwnerEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [analyticsError, setAnalyticsError] = useState('')
  const [result, setResult] = useState('')
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    let active = true

    fetchAnalytics(dateFilter)
      .then(({ publicEvents, ownerEvents: fetchedOwnerEvents }) => {
        if (!active) return
        setEvents(publicEvents)
        setOwnerEvents(fetchedOwnerEvents)
        setAnalyticsError('')
      })
      .catch((error) => {
        if (!active) return
        console.error('Analytics loading failed:', error)
        setAnalyticsError(error.message || 'Unable to load analytics.')
        setEvents([])
        setOwnerEvents([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [dateFilter, refreshVersion])

  function handleDateFilterChange(event) {
    if (event.target.value !== dateFilter) {
      setLoading(true)
      setDateFilter(event.target.value)
    }
  }

  function handleAnalyticsRefresh() {
    setLoading(true)
    setRefreshVersion((current) => current + 1)
  }

  async function testAdminAccess() {
    setTesting(true)
    setResult('Testing administrator permissions...')

    const testKey = `security-test-${Date.now()}`

    try {
      const { error: insertError } = await supabase
        .from('site_settings')
        .insert({
          setting_key: testKey,
          setting_value: { test: true },
          description: 'Temporary security test',
        })

      if (insertError) throw insertError

      const { error: updateError } = await supabase
        .from('site_settings')
        .update({
          setting_value: { test: true, updated: true },
        })
        .eq('setting_key', testKey)

      if (updateError) throw updateError

      const { error: deleteError } = await supabase
        .from('site_settings')
        .delete()
        .eq('setting_key', testKey)

      if (deleteError) throw deleteError

      setResult(
        'SUCCESS: Administrator can create, update and delete CMS records.'
      )
    } catch (error) {
      setResult(`FAILED: ${error.message}`)
    } finally {
      setTesting(false)
    }
  }

  const pageViews = events.filter(
    (event) => event.event_type === 'page_view'
  )

  const musicPlays = events.filter(
    (event) => event.event_type === 'music_play'
  )

  const uniqueVisitors = new Set(
    pageViews.map((event) => event.visitor_id)
  ).size

  // A returning visitor must have visited in more than one session.
  const visitorSessions = new Map()

  pageViews.forEach((event) => {
    if (!event.session_id) return

    if (!visitorSessions.has(event.visitor_id)) {
      visitorSessions.set(event.visitor_id, new Set())
    }

    visitorSessions.get(event.visitor_id).add(event.session_id)
  })

  const returningVisitors = [...visitorSessions.values()].filter(
    (sessions) => sessions.size >= 2
  ).length

  const pageCounts = new Map()

  pageViews.forEach((event) => {
    const path = event.page_path || 'Unknown page'
    pageCounts.set(path, (pageCounts.get(path) || 0) + 1)
  })

  const popularPages = [...pageCounts.entries()]
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)

  const trackCounts = new Map()

  musicPlays.forEach((event) => {
    const key = event.content_id
      ? `id:${event.content_id}`
      : `title:${event.content_title || 'unknown-track'}`
    const current = trackCounts.get(key)

    trackCounts.set(key, {
      id: event.content_id || null,
      title: current?.title || event.content_title || 'Untitled track',
      plays: (current?.plays || 0) + 1,
    })
  })

  const popularTracks = [...trackCounts.values()]
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 5)

  const trendData = useMemo(
    () => getTrendData(events, dateFilter),
    [events, dateFilter]
  )

  const ownerPageViews = ownerEvents.filter(
    (event) => event.event_type === 'page_view'
  )

  const ownerMusicPlays = ownerEvents.filter(
    (event) => event.event_type === 'music_play'
  )

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Dashboard</h1>
        <p>
          Monitor your website traffic, music engagement and
          content performance.
        </p>
      </header>

      <section className="dashboard-overview">
        <div className="analytics-toolbar">
          <div>
            <h2>Website Analytics</h2>
            <p>Official public visitor and engagement statistics.</p>
          </div>

          <div className="analytics-controls">
            <select
              value={dateFilter}
              onChange={handleDateFilterChange}
              aria-label="Analytics date range"
            >
              {DATE_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn"
              onClick={handleAnalyticsRefresh}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {analyticsError && (
          <p className="error-message">{analyticsError}</p>
        )}

        <div className="analytics-stats">
          <article className="analytics-card">
            <span>Page Views</span>
            <strong>{loading ? '—' : pageViews.length.toLocaleString()}</strong>
            <small>Public website page visits</small>
          </article>

          <article className="analytics-card">
            <span>Unique Visitors</span>
            <strong>{loading ? '—' : uniqueVisitors.toLocaleString()}</strong>
            <small>Distinct public visitor IDs</small>
          </article>

          <article className="analytics-card">
            <span>Returning Visitors</span>
            <strong>{loading ? '—' : returningVisitors.toLocaleString()}</strong>
            <small>Visitors returning in separate sessions</small>
          </article>

          <article className="analytics-card">
            <span>Qualified Music Plays</span>
            <strong>{loading ? '—' : musicPlays.length.toLocaleString()}</strong>
            <small>On-site plays reaching at least 30 seconds</small>
          </article>
        </div>

        <p className="analytics-note">
          Test records and verified owner activity are excluded
          from public statistics.
        </p>
      </section>

      <section className="dashboard-overview">
        <h2>Traffic Trends</h2>
        <p>See how public visitors engage with your website over time.</p>

        {loading ? (
          <p>Loading traffic trends...</p>
        ) : (
          <div className="analytics-trend-grid">
            <TrendChart
              title="Page Views"
              data={trendData}
              dataKey="pageViews"
              colorClass="analytics-bar-primary"
            />

            <TrendChart
              title="Unique Visitors"
              data={trendData}
              dataKey="visitors"
              colorClass="analytics-bar-secondary"
            />

            <TrendChart
              title="Qualified Music Plays"
              data={trendData}
              dataKey="musicPlays"
              colorClass="analytics-bar-music"
            />
          </div>
        )}

        <p className="analytics-note">
          Today uses hourly intervals, 7 and 30 days use daily intervals,
          and All time uses monthly intervals.
        </p>
      </section>

      <div className="analytics-columns">
        <section className="dashboard-overview">
          <h2>Popular Pages</h2>

          {loading ? (
            <p>Loading page statistics...</p>
          ) : popularPages.length === 0 ? (
            <p>No official page-view data for this period yet.</p>
          ) : (
            <div className="analytics-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Views</th>
                  </tr>
                </thead>
                <tbody>
                  {popularPages.map((page) => (
                    <tr key={page.path}>
                      <td>{page.path}</td>
                      <td>{page.views.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-overview">
          <h2>Top Music Tracks</h2>

          {loading ? (
            <p>Loading music statistics...</p>
          ) : popularTracks.length === 0 ? (
            <p>
              No qualified music plays yet. Plays will appear after
              a published on-site audio preview reaches 30 seconds.
            </p>
          ) : (
            <div className="analytics-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Track</th>
                    <th>Plays</th>
                  </tr>
                </thead>
                <tbody>
                  {popularTracks.map((track) => (
                    <tr key={track.id || track.title}>
                      <td>{track.title}</td>
                      <td>{track.plays.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="dashboard-overview">
        <h2>Recent Public Tracking Activity</h2>

        {loading ? (
          <p>Loading recent activity...</p>
        ) : events.length === 0 ? (
          <p>No official public tracking activity for this period yet.</p>
        ) : (
          <div className="analytics-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Page / Content</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 15).map((event) => (
                  <tr key={event.id}>
                    <td>
                      {event.event_type === 'music_play'
                        ? 'Music play'
                        : 'Page view'}
                    </td>
                    <td>
                      {event.event_type === 'music_play'
                        ? event.content_title || 'Untitled track'
                        : event.page_path || 'Unknown page'}
                    </td>
                    <td>{formatDate(event.occurred_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="dashboard-overview">
        <h2>Owner Activity</h2>
        <p>
          Your own website activity is recorded separately and
          does not contribute to public visitor statistics.
        </p>

        <div className="analytics-stats">
          <article className="analytics-card">
            <span>Your Page Views</span>
            <strong>
              {loading ? '—' : ownerPageViews.length.toLocaleString()}
            </strong>
            <small>Your visits to public website pages</small>
          </article>

          <article className="analytics-card">
            <span>Your Qualified Music Plays</span>
            <strong>
              {loading ? '—' : ownerMusicPlays.length.toLocaleString()}
            </strong>
            <small>Your on-site previews reaching at least 30 seconds</small>
          </article>
        </div>

        <h3>Recent Owner Activity</h3>

        {loading ? (
          <p>Loading owner activity...</p>
        ) : ownerEvents.length === 0 ? (
          <p>No owner activity recorded for this period yet.</p>
        ) : (
          <div className="analytics-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Page / Content</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {ownerEvents.slice(0, 15).map((event) => (
                  <tr key={event.id}>
                    <td>
                      {event.event_type === 'music_play'
                        ? 'Music play'
                        : 'Page view'}
                    </td>
                    <td>
                      {event.event_type === 'music_play'
                        ? event.content_title || 'Untitled track'
                        : event.page_path || 'Unknown page'}
                    </td>
                    <td>{formatDate(event.occurred_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="dashboard-overview">
        <h2>Content Management</h2>
        <p>
          Manage your music, portfolio, media, services,
          homepage content, and client enquiries from here.
        </p>
      </section>

      <section className="dashboard-overview">
        <h2>Administrator Permissions Test</h2>
        <p>
          Check whether your administrator account can create,
          update and delete CMS records.
        </p>

        <button
          type="button"
          className="btn"
          onClick={testAdminAccess}
          disabled={testing}
        >
          {testing ? 'Testing...' : 'Run Permission Test'}
        </button>

        {result && (
          <p
            className={
              result.startsWith('SUCCESS')
                ? 'success-message'
                : result.startsWith('FAILED')
                  ? 'error-message'
                  : ''
            }
          >
            {result}
          </p>
        )}
      </section>
    </main>
  )
}

export default Dashboard
