
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const feedbackStatuses = ['draft', 'published', 'archived']
const enquiryStatuses = ['new', 'in_progress', 'resolved', 'archived']

function FeedbackManager() {
  const [activeTab, setActiveTab] = useState('feedback')
  const [feedback, setFeedback] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedEnquiry, setSelectedEnquiry] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchRecords()
  }, [])

  async function fetchRecords() {
    setLoading(true)
    setError('')

    try {
      const [feedbackResult, enquiriesResult] = await Promise.all([
        supabase
          .from('client_feedback')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('enquiries')
          .select('*')
          .order('created_at', { ascending: false })
      ])

      if (feedbackResult.error) throw feedbackResult.error
      if (enquiriesResult.error) throw enquiriesResult.error

      setFeedback(feedbackResult.data || [])
      setEnquiries(enquiriesResult.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load records.')
    } finally {
      setLoading(false)
    }
  }

  async function updateFeedback(id, updates) {
    setSavingId(id)
    setError('')
    setSuccess('')

    const safeUpdates = {
      ...updates,
      ...(updates.status && updates.status !== 'published'
        ? { is_featured: false }
        : {}),
      updated_at: new Date().toISOString()
    }

    try {
      const { error } = await supabase
        .from('client_feedback')
        .update(safeUpdates)
        .eq('id', id)

      if (error) throw error

      setFeedback(current =>
        current.map(item =>
          item.id === id ? { ...item, ...safeUpdates } : item
        )
      )

      setSuccess('Feedback updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update feedback.')
    } finally {
      setSavingId(null)
    }
  }

  async function updateEnquiry(id, status) {
    setSavingId(id)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase
        .from('enquiries')
        .update({
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) throw error

      setEnquiries(current =>
        current.map(item =>
          item.id === id ? { ...item, status } : item
        )
      )

      setSelectedEnquiry(current =>
        current?.id === id ? { ...current, status } : current
      )

      setSuccess('Enquiry status updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update enquiry.')
    } finally {
      setSavingId(null)
    }
  }

  async function deleteRecord(table, id) {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this record? This cannot be undone.'
    )

    if (!confirmed) return

    setSavingId(id)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)

      if (error) throw error

      if (table === 'client_feedback') {
        setFeedback(current => current.filter(item => item.id !== id))
      } else {
        setEnquiries(current => current.filter(item => item.id !== id))
        setSelectedEnquiry(null)
      }

      setSuccess('Record deleted successfully.')
    } catch (err) {
      setError(err.message || 'Unable to delete record.')
    } finally {
      setSavingId(null)
    }
  }

  function formatDate(value) {
    if (!value) return 'Date unavailable'

    return new Date(value).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  const filteredFeedback = feedback.filter(item =>
    filter === 'all' ? true : item.status === filter
  )

  const filteredEnquiries = enquiries.filter(item =>
    filter === 'all' ? true : item.status === filter
  )

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Feedback & Enquiries</h1>
        <p>Manage client testimonials and incoming project enquiries.</p>
      </header>

      <section className="dashboard-overview">
        <div className="dashboard-stats">
          <article>
            <h3>{feedback.length}</h3>
            <p>Total Feedback</p>
          </article>

          <article>
            <h3>{feedback.filter(item => item.status === 'published').length}</h3>
            <p>Published Testimonials</p>
          </article>

          <article>
            <h3>{enquiries.filter(item => item.status === 'new').length}</h3>
            <p>New Enquiries</p>
          </article>

          <article>
            <h3>{enquiries.length}</h3>
            <p>Total Enquiries</p>
          </article>
        </div>
      </section>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <nav className="management-tabs">
        <button
          type="button"
          onClick={() => {
            setActiveTab('feedback')
            setFilter('all')
            setSelectedEnquiry(null)
            setError('')
            setSuccess('')
          }}
          aria-pressed={activeTab === 'feedback'}
        >
          Client Feedback ({feedback.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('enquiries')
            setFilter('all')
            setSelectedEnquiry(null)
            setError('')
            setSuccess('')
          }}
          aria-pressed={activeTab === 'enquiries'}
        >
          Enquiries ({enquiries.length})
        </button>
      </nav>

      {activeTab === 'feedback' && (
        <section className="management-workspace">
          <div className="management-heading">
            <h2>Client Feedback</h2>

            <select
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >
              <option value="all">All Feedback</option>
              {feedbackStatuses.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p>Loading feedback...</p>
          ) : filteredFeedback.length === 0 ? (
            <p>No feedback records found.</p>
          ) : (
            <div className="management-list">
              {filteredFeedback.map(item => (
                <article className="management-card" key={item.id}>
                  <div>
                    <h3>{item.client_name}</h3>
                    <p>{item.feedback}</p>

                    <p>
                      Rating: {item.rating ? `${item.rating}/5` : 'Not rated'}
                    </p>

                    <small>{formatDate(item.created_at)}</small>
                  </div>

                  <div className="management-actions">
                    <label>
                      Publication status
                      <select
                        value={item.status}
                        disabled={savingId === item.id}
                        onChange={event =>
                          updateFeedback(item.id, { status: event.target.value })
                        }
                      >
                        {feedbackStatuses.map(status => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Featured testimonial
                      <input
                        type="checkbox"
                        checked={Boolean(item.is_featured)}
                        disabled={savingId === item.id || item.status !== 'published'}
                        onChange={event =>
                          updateFeedback(item.id, {
                            is_featured: event.target.checked
                          })
                        }
                      />
                    </label>

                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => deleteRecord('client_feedback', item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'enquiries' && (
        <section className="management-workspace">
          <div className="management-heading">
            <h2>Project Enquiries</h2>

            <select
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >
              <option value="all">All Enquiries</option>
              {enquiryStatuses.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p>Loading enquiries...</p>
          ) : filteredEnquiries.length === 0 ? (
            <p>No enquiries found.</p>
          ) : (
            <div className="management-list">
              {filteredEnquiries.map(item => (
                <article className="management-card" key={item.id}>
                  <div>
                    <h3>{item.sender_name}</h3>
                    <p>{item.subject || 'Project enquiry'}</p>
                    <p>{item.service_interest || 'Service not specified'}</p>
                    <small>{formatDate(item.created_at)}</small>
                  </div>

                  <div className="management-actions">
                    <button
                      type="button"
                      onClick={() => setSelectedEnquiry(item)}
                    >
                      View Details
                    </button>

                    <label>
                      Status
                      <select
                        value={item.status}
                        disabled={savingId === item.id}
                        onChange={event =>
                          updateEnquiry(item.id, event.target.value)
                        }
                      >
                        {enquiryStatuses.map(status => (
                          <option key={status} value={status}>
                            {status.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => deleteRecord('enquiries', item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedEnquiry && (
        <section className="management-workspace">
          <h2>Enquiry Details</h2>

          <p><strong>Name:</strong> {selectedEnquiry.sender_name}</p>
          <p><strong>Email:</strong> {selectedEnquiry.sender_email || 'Not provided'}</p>
          <p><strong>Subject:</strong> {selectedEnquiry.subject || 'Not provided'}</p>
          <p><strong>Service:</strong> {selectedEnquiry.service_interest || 'Not specified'}</p>
          <p><strong>Message:</strong></p>
          <p>{selectedEnquiry.message || 'No message provided.'}</p>
          <p><strong>Received:</strong> {formatDate(selectedEnquiry.created_at)}</p>

          {selectedEnquiry.sender_email && (
            <a
              href={`mailto:${selectedEnquiry.sender_email}?subject=${encodeURIComponent(
                `Re: ${selectedEnquiry.subject || 'Your enquiry'}`
              )}`}
            >
              Reply by Email
            </a>
          )}

          <button
            type="button"
            onClick={() => setSelectedEnquiry(null)}
          >
            Close Details
          </button>
        </section>
      )}

      <button type="button" onClick={fetchRecords} disabled={loading}>
        Refresh Records
      </button>
    </main>
  )
}

export default FeedbackManager
