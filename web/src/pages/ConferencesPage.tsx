import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { useAuth } from '../hooks/useAuth'
import {
  createConference,
  listConferencesForUser,
  updateConferenceStatus,
} from '../services/conferenceService'
import {
  deleteConferenceAnnouncement,
  deleteConferenceSession,
  listConferenceAnnouncements,
  listConferenceFeedback,
  listConferenceSessions,
  upsertConferenceAnnouncement,
  upsertConferenceSession,
} from '../services/participantService'
import type {
  Announcement,
  Conference,
  ConferenceSession,
  ConferenceStatus,
  ParticipantFeedback,
} from '../types/domain'

export const ConferencesPage = () => {
  const { appUser } = useAuth()
  const [conferences, setConferences] = useState<Conference[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [status, setStatus] = useState<ConferenceStatus>('draft')
  const [selectedConferenceId, setSelectedConferenceId] = useState('')
  const [sessions, setSessions] = useState<ConferenceSession[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [feedback, setFeedback] = useState<ParticipantFeedback[]>([])
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionStartsAt, setSessionStartsAt] = useState('')
  const [sessionEndsAt, setSessionEndsAt] = useState('')
  const [sessionRoom, setSessionRoom] = useState('')
  const [sessionOnlineLink, setSessionOnlineLink] = useState('')
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null)
  const [announcementTitle, setAnnouncementTitle] = useState('')
  const [announcementBody, setAnnouncementBody] = useState('')
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null)
  const managementSectionRef = useRef<HTMLElement | null>(null)

  const deduplicatedFeedback = useMemo(() => {
    const latestByUser = new Map<string, ParticipantFeedback>()
    for (const item of feedback) {
      const current = latestByUser.get(item.user_id)
      if (!current || new Date(item.created_at).getTime() > new Date(current.created_at).getTime()) {
        latestByUser.set(item.user_id, item)
      }
    }
    return Array.from(latestByUser.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
  }, [feedback])

  const loadConferences = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      if (!appUser) {
        setConferences([])
        return
      }

      const data = await listConferencesForUser(appUser.firebaseUid, appUser.id)
      const visibleConferences =
        appUser.role === 'organizer'
          ? data.filter((conference) => conference.created_by === appUser.id)
          : data

      setConferences(visibleConferences)
      if (!selectedConferenceId && visibleConferences.length > 0) {
        setSelectedConferenceId(visibleConferences[0].id)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load conferences')
    } finally {
      setIsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    void loadConferences()
  }, [loadConferences])

  const loadConferenceDetails = useCallback(async () => {
    if (!appUser || !selectedConferenceId) {
      setSessions([])
      setAnnouncements([])
      setFeedback([])
      return
    }

    try {
      setDetailsLoading(true)
      const [sessionRows, announcementRows, feedbackRows] = await Promise.all([
        listConferenceSessions({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
        listConferenceAnnouncements({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
        listConferenceFeedback({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
      ])

      setSessions(sessionRows)
      setAnnouncements(announcementRows)
      setFeedback(feedbackRows)
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Failed to load conference engagement',
      )
    } finally {
      setDetailsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    void loadConferenceDetails()
  }, [loadConferenceDetails])

  const handleCreateConference = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser) {
      setError('Please sign in before creating a conference.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await createConference({
        firebaseUid: appUser.firebaseUid,
        title,
        description,
        startAt,
        endAt,
        status,
      })

      setTitle('')
      setDescription('')
      setStartAt('')
      setEndAt('')
      setStatus('draft')
      await loadConferences()
      setMessage('Conference created successfully.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to create conference')
    }
  }

  const handleStatusChange = async (conferenceId: string, nextStatus: ConferenceStatus) => {
    try {
      setMessage(null)
      if (!appUser) {
        setError('Please sign in to update conference status.')
        return
      }

      await updateConferenceStatus({
        firebaseUid: appUser.firebaseUid,
        conferenceId,
        status: nextStatus,
      })
      await loadConferences()
      setMessage('Conference status updated.')
    } catch (statusError) {
      setMessage(null)
      setError(statusError instanceof Error ? statusError.message : 'Status update failed')
    }
  }

  const handleCreateSession = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before creating a session.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await upsertConferenceSession({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        title: sessionTitle,
        startsAt: sessionStartsAt,
        endsAt: sessionEndsAt,
        room: sessionRoom,
        onlineLink: sessionOnlineLink,
        sessionId: editingSessionId ?? undefined,
      })

      setSessionTitle('')
      setSessionStartsAt('')
      setSessionEndsAt('')
      setSessionRoom('')
      setSessionOnlineLink('')
      setEditingSessionId(null)
      await loadConferenceDetails()
      setMessage(editingSessionId ? 'Programme session updated.' : 'Programme session published.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to publish session')
    }
  }

  const handlePublishAnnouncement = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before posting updates.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await upsertConferenceAnnouncement({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        title: announcementTitle,
        body: announcementBody,
        announcementId: editingAnnouncementId ?? undefined,
      })

      setAnnouncementTitle('')
      setAnnouncementBody('')
      setEditingAnnouncementId(null)
      await loadConferenceDetails()
      setMessage(editingAnnouncementId ? 'Participant update edited.' : 'Participant update published.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to publish update')
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before deleting sessions.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await deleteConferenceSession({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        sessionId,
      })

      if (editingSessionId === sessionId) {
        setEditingSessionId(null)
        setSessionTitle('')
        setSessionStartsAt('')
        setSessionEndsAt('')
        setSessionRoom('')
        setSessionOnlineLink('')
      }

      await loadConferenceDetails()
      setMessage('Programme session deleted.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to delete session')
    }
  }

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before deleting updates.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await deleteConferenceAnnouncement({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        announcementId,
      })

      if (editingAnnouncementId === announcementId) {
        setEditingAnnouncementId(null)
        setAnnouncementTitle('')
        setAnnouncementBody('')
      }

      await loadConferenceDetails()
      setMessage('Participant update deleted.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to delete update')
    }
  }

  const handleEditSession = (session: ConferenceSession) => {
    setEditingSessionId(session.id)
    setSessionTitle(session.title)
    setSessionStartsAt(new Date(session.starts_at).toISOString().slice(0, 16))
    setSessionEndsAt(new Date(session.ends_at).toISOString().slice(0, 16))
    setSessionRoom(session.room ?? '')
    setSessionOnlineLink(session.online_link ?? '')
    setMessage('Editing selected session.')
  }

  const handleEditAnnouncement = (announcement: Announcement) => {
    setEditingAnnouncementId(announcement.id)
    setAnnouncementTitle(announcement.title)
    setAnnouncementBody(announcement.body)
    setMessage('Editing selected update.')
  }

  const handleSelectConference = (conference: Conference) => {
    setSelectedConferenceId(conference.id)
    setMessage(`Managing programme for ${conference.title}.`)

    setTimeout(() => {
      managementSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Conference Hub"
        subtitle="Create and manage conferences that authors can target for submissions."
      >
        <section className="submission-grid">
          <form className="submission-main-card" onSubmit={handleCreateConference}>
            <div className="submission-card-head">
              <h3>Create Conference</h3>
              <span>Organizer</span>
            </div>

            <label>
              Conference Title
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Conference title"
              />
            </label>

            <label>
              Description
              <textarea
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Conference description"
                rows={4}
              />
            </label>

            <div className="two-col-fields">
              <label>
                Start
                <input
                  required
                  type="datetime-local"
                  value={startAt}
                  onChange={(event) => setStartAt(event.target.value)}
                />
              </label>
              <label>
                End
                <input
                  required
                  type="datetime-local"
                  value={endAt}
                  onChange={(event) => setEndAt(event.target.value)}
                />
              </label>
            </div>

            <label>
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as ConferenceStatus)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            <div className="submission-actions">
              <button className="btn btn-primary" type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : 'Create Conference'}
              </button>
            </div>
          </form>

          <aside className="submission-side-col">
            <article className="tip-card">
              <h4>Next Step</h4>
              <p>
                After conference creation, switch status to published and proceed to the
                submissions board for reviewer assignments.
              </p>
              <Link className="full-history-btn" to="/app/submissions">
                Open Submissions Board
              </Link>
            </article>
          </aside>
        </section>

        {error ? <p className="author-error">{error}</p> : null}
        {message ? <p className="muted">{message}</p> : null}

        <section className="recent-submissions">
          <div className="row-head">
            <h3>All Conferences</h3>
          </div>
          <div className="manuscript-list">
            {conferences.map((conference) => (
              <article key={conference.id} className="manuscript-card">
                <div>
                  <span className={`status-chip status-${conference.status}`}>{conference.status}</span>
                  <h4>{conference.title}</h4>
                  <p>{conference.description ?? 'No description provided.'}</p>
                </div>
                <div className="submission-actions">
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleSelectConference(conference)}
                  >
                    Manage Program
                  </button>
                  <select
                    value={conference.status}
                    onChange={(event) =>
                      void handleStatusChange(conference.id, event.target.value as ConferenceStatus)
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </article>
            ))}
            {!isLoading && conferences.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No conferences yet</h4>
                  <p>Create your first conference from the form above.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>

        {selectedConferenceId ? (
          <section className="submission-grid" ref={managementSectionRef}>
            <article className="submission-main-card">
              <div className="submission-card-head">
                <h3>Programme & Updates</h3>
                <span>
                  {conferences.find((conference) => conference.id === selectedConferenceId)?.title ??
                    'Organizer'}
                </span>
              </div>

              <form onSubmit={handleCreateSession} style={{ display: 'grid', gap: '0.6rem' }}>
                <h4>{editingSessionId ? 'Edit Session' : 'Create Session'}</h4>
                <input
                  required
                  value={sessionTitle}
                  onChange={(event) => setSessionTitle(event.target.value)}
                  placeholder="Session title"
                />
                <div className="two-col-fields">
                  <label>
                    Starts At
                    <input
                      required
                      type="datetime-local"
                      value={sessionStartsAt}
                      onChange={(event) => setSessionStartsAt(event.target.value)}
                    />
                  </label>
                  <label>
                    Ends At
                    <input
                      required
                      type="datetime-local"
                      value={sessionEndsAt}
                      onChange={(event) => setSessionEndsAt(event.target.value)}
                    />
                  </label>
                </div>
                <input
                  value={sessionRoom}
                  onChange={(event) => setSessionRoom(event.target.value)}
                  placeholder="Room (for in-person sessions)"
                />
                <input
                  value={sessionOnlineLink}
                  onChange={(event) => setSessionOnlineLink(event.target.value)}
                  placeholder="Online link (for virtual sessions)"
                />
                <button className="btn btn-primary" type="submit">
                  {editingSessionId ? 'Update Session' : 'Publish Session'}
                </button>
                {editingSessionId ? (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setEditingSessionId(null)
                      setSessionTitle('')
                      setSessionStartsAt('')
                      setSessionEndsAt('')
                      setSessionRoom('')
                      setSessionOnlineLink('')
                      setMessage('Session editing cancelled.')
                    }}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </form>

              <form
                onSubmit={handlePublishAnnouncement}
                style={{ display: 'grid', gap: '0.6rem', marginTop: '1rem' }}
              >
                <h4>{editingAnnouncementId ? 'Edit Update' : 'Post Update'}</h4>
                <input
                  required
                  value={announcementTitle}
                  onChange={(event) => setAnnouncementTitle(event.target.value)}
                  placeholder="Update title"
                />
                <textarea
                  required
                  rows={4}
                  value={announcementBody}
                  onChange={(event) => setAnnouncementBody(event.target.value)}
                  placeholder="Write update for participants"
                />
                <button className="btn btn-primary" type="submit">
                  {editingAnnouncementId ? 'Update Announcement' : 'Publish Update'}
                </button>
                {editingAnnouncementId ? (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setEditingAnnouncementId(null)
                      setAnnouncementTitle('')
                      setAnnouncementBody('')
                      setMessage('Announcement editing cancelled.')
                    }}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </form>
            </article>

            <aside className="submission-side-col">
              <article className="tip-card">
                <h4>Published Sessions</h4>
                {detailsLoading ? <p className="muted">Loading sessions...</p> : null}
                <ul>
                  {sessions.slice(0, 6).map((session) => (
                    <li key={session.id} style={{ marginBottom: '0.6rem' }}>
                      <strong>{session.title}</strong>
                      <p>{new Date(session.starts_at).toLocaleString()}</p>
                      <div className="submission-actions">
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleEditSession(session)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => void handleDeleteSession(session.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="tip-card">
                <h4>Recent Updates</h4>
                <ul>
                  {announcements.slice(0, 5).map((announcement) => (
                    <li key={announcement.id} style={{ marginBottom: '0.6rem' }}>
                      <strong>{announcement.title}</strong>
                      <p>{announcement.body}</p>
                      <div className="submission-actions">
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleEditAnnouncement(announcement)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => void handleDeleteAnnouncement(announcement.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                {!detailsLoading && announcements.length === 0 ? <p>No updates yet.</p> : null}
              </article>

              <article className="tip-card">
                <h4>Participant Feedback</h4>
                <p>Total responses: {deduplicatedFeedback.length}</p>
                <ul>
                  {deduplicatedFeedback.slice(0, 5).map((item, index) => (
                    <li key={`${item.id}-${item.user_id}-${index}`} style={{ marginBottom: '0.6rem' }}>
                      <p style={{ margin: '0 0 0.2rem', fontWeight: 700 }}>
                        {item.participant_name ?? 'Participant'}
                      </p>
                      <strong>Rating: {item.rating}/5</strong>
                      <p>{item.comments ?? 'No comments provided.'}</p>
                    </li>
                  ))}
                </ul>
                {!detailsLoading && deduplicatedFeedback.length === 0 ? <p>No feedback submitted yet.</p> : null}
              </article>
            </aside>
          </section>
        ) : null}
      </OrganizerWorkspace>
    )
  }

  return (
    <section className="grid-2">
      <article className="panel">
        <h2>Organizer: Create Conference</h2>
        <form onSubmit={handleCreateConference} style={{ display: 'grid', gap: '0.7rem' }}>
          <input
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Conference title"
          />
          <textarea
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Conference description"
            rows={4}
          />
          <label>
            Start
            <input
              required
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
            />
          </label>
          <label>
            End
            <input
              required
              type="datetime-local"
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
            />
          </label>
          <label>
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value as ConferenceStatus)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <button className="btn btn-primary" type="submit">
            Create Conference
          </button>
        </form>
      </article>

      <article className="panel">
        <h2>Conferences</h2>
        {isLoading ? <p className="muted">Loading conferences...</p> : null}
        {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}
        <div style={{ display: 'grid', gap: '0.7rem' }}>
          {conferences.map((conference) => (
            <div
              key={conference.id}
              style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '0.8rem' }}
            >
              <strong>{conference.title}</strong>
              <p className="muted" style={{ margin: '0.3rem 0' }}>
                {conference.description ?? 'No description provided.'}
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge">{conference.status}</span>
                <select
                  value={conference.status}
                  onChange={(event) =>
                    void handleStatusChange(
                      conference.id,
                      event.target.value as ConferenceStatus,
                    )
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          ))}
          {!isLoading && conferences.length === 0 ? (
            <p className="muted">No conferences yet. Create one from the form.</p>
          ) : null}
        </div>
      </article>
    </section>
  )
}
