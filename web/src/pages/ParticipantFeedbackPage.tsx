import { useCallback, useEffect, useMemo, useState } from 'react'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { useAuth } from '../hooks/useAuth'
import { listConferencesForUser } from '../services/conferenceService'
import { listConferenceFeedback } from '../services/participantService'
import type { Conference, ParticipantFeedback } from '../types/domain'

export const ParticipantFeedbackPage = () => {
  const { appUser } = useAuth()
  const [conferences, setConferences] = useState<Conference[]>([])
  const [selectedConferenceId, setSelectedConferenceId] = useState('')
  const [feedbackRows, setFeedbackRows] = useState<ParticipantFeedback[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadConferences = useCallback(async () => {
    if (!appUser) return

    try {
      setError(null)
      setIsLoading(true)
      const rows = await listConferencesForUser(appUser.firebaseUid, appUser.id)
      const visibleConferences = rows.filter((conference) => conference.created_by === appUser.id)
      setConferences(visibleConferences)
      if (!selectedConferenceId && visibleConferences.length > 0) {
        setSelectedConferenceId(visibleConferences[0].id)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load conferences.')
    } finally {
      setIsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    void loadConferences()
  }, [loadConferences])

  const loadFeedback = useCallback(async () => {
    if (!appUser || !selectedConferenceId) {
      setFeedbackRows([])
      return
    }

    try {
      setError(null)
      setIsLoading(true)
      const rows = await listConferenceFeedback({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
      })
      setFeedbackRows(rows)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load participant feedback.')
    } finally {
      setIsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    void loadFeedback()
  }, [loadFeedback])

  const averageRating = useMemo(() => {
    if (feedbackRows.length === 0) return 0
    const total = feedbackRows.reduce((sum, row) => sum + row.rating, 0)
    return Math.round((total / feedbackRows.length) * 100) / 100
  }, [feedbackRows])

  const deduplicatedFeedbackRows = useMemo(() => {
    const latestByUser = new Map<string, ParticipantFeedback>()
    for (const row of feedbackRows) {
      const current = latestByUser.get(row.user_id)
      if (!current || new Date(row.created_at).getTime() > new Date(current.created_at).getTime()) {
        latestByUser.set(row.user_id, row)
      }
    }

    return Array.from(latestByUser.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
  }, [feedbackRows])

  return (
    <OrganizerWorkspace
      title="Participant Feedback"
      subtitle="Review participant ratings and comments conference-by-conference."
    >
      {error ? <p className="author-error">{error}</p> : null}
      {isLoading ? <p className="muted">Loading feedback...</p> : null}

      <section className="author-stats-grid reviewer-metrics-grid">
        <article className="stat-card stat-card-main">
          <p>Total Responses</p>
          <h2>{String(deduplicatedFeedbackRows.length).padStart(2, '0')}</h2>
        </article>
        <article className="stat-card">
          <p>Average Rating</p>
          <h3>{averageRating.toFixed(2)} / 5</h3>
        </article>
      </section>

      <section className="recent-submissions">
        <div className="row-head">
          <h3>Feedback Feed</h3>
        </div>

        <label style={{ display: 'block', marginBottom: '0.8rem' }}>
          Conference
          <select
            value={selectedConferenceId}
            onChange={(event) => setSelectedConferenceId(event.target.value)}
          >
            {conferences.map((conference) => (
              <option key={conference.id} value={conference.id}>
                {conference.title}
              </option>
            ))}
          </select>
        </label>

        <div className="manuscript-list">
          {deduplicatedFeedbackRows.map((row, index) => (
            <article key={`${row.id}-${row.user_id}-${index}`} className="manuscript-card">
              <div>
                <span className="status-chip status-submitted">rating {row.rating}/5</span>
                <h4>{row.participant_name ?? 'Participant'}</h4>
                <p>{row.comments ?? 'No comments provided.'}</p>
                <p className="muted">Submitted: {new Date(row.created_at).toLocaleString()}</p>
              </div>
            </article>
          ))}

          {!isLoading && deduplicatedFeedbackRows.length === 0 ? (
            <article className="manuscript-card">
              <div>
                <span className="status-chip status-draft">empty</span>
                <h4>No participant feedback yet</h4>
                <p>Feedback will appear here after participants submit their responses.</p>
              </div>
            </article>
          ) : null}
        </div>
      </section>
    </OrganizerWorkspace>
  )
}
