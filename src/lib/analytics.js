
import { supabase } from './supabase'

function getOrCreateId(storage, key) {
  let id = storage.getItem(key)

  if (!id) {
    id = crypto.randomUUID()
    storage.setItem(key, id)
  }

  return id
}

export async function recordAnalyticsEvent(event) {
  try {
    const visitorId = getOrCreateId(
      localStorage,
      'yungmora-analytics-visitor'
    )

    const sessionId = getOrCreateId(
      sessionStorage,
      'yungmora-analytics-session'
    )

    // Let Supabase verify whether this visitor is the site owner.
    const { data: isOwner, error: ownerError } =
      await supabase.rpc('is_site_owner')

    if (ownerError) {
      console.error('Owner verification failed:', ownerError.message)
      return
    }

    const { error } = await supabase
      .from('site_analytics_events')
      .insert({
        event_type: event.event_type,
        visitor_id: visitorId,
        session_id: sessionId,
        page_path: event.page_path || window.location.hash,
        content_id: event.content_id || null,
        content_title: event.content_title || null,
        is_test: false,
        is_owner: isOwner === true,
      })

    if (error) {
      console.error('Analytics recording failed:', error.message)
    }
  } catch (error) {
    console.error('Analytics error:', error)
  }
}
