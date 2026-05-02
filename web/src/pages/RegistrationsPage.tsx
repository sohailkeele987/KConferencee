import { useCallback, useEffect, useMemo, useState } from 'react'
import { ParticipantWorkspace } from '../components/layout/ParticipantWorkspace'
import { useAuth } from '../hooks/useAuth'
import {
  cancelConferenceRegistration,
  listParticipantConferences,
  registerForConference,
  type ParticipantConference,
} from '../services/registrationService'
import {
  getSupplementarySignedUrl,
  listConferenceAnnouncements,
  listConferenceSessions,
  listConferenceSubmissionsForParticipant,
  listParticipantDocumentsForUser,
  submitParticipantFeedback,
  uploadParticipantDocument,
} from '../services/participantService'
import { getManuscriptSignedUrl } from '../services/reviewService'
import type {
  Announcement,
  ConferenceSession,
  ConferenceSubmissionPreview,
  ParticipantDocument,
} from '../types/domain'

export const RegistrationsPage = () => {
  const { appUser } = useAuth()
  const [conferences, setConferences] = useState<ParticipantConference[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'not_registered' | 'registered' | 'waitlisted' | 'checked_in' | 'cancelled'
  >('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedConferenceId, setSelectedConferenceId] = useState('')
  const [sessions, setSessions] = useState<ConferenceSession[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [submissions, setSubmissions] = useState<ConferenceSubmissionPreview[]>([])
  const [participantDocuments, setParticipantDocuments] = useState<ParticipantDocument[]>([])
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackComments, setFeedbackComments] = useState('')
  const [documentTitle, setDocumentTitle] = useState('')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [isUploadingDocument, setIsUploadingDocument] = useState(false)

  const loadData = useCallback(async () => {
    if (!appUser) return

    try {
      setIsLoading(true)
      setError(null)
      const rows = await listParticipantConferences(appUser.firebaseUid)
      setConferences(rows)
      if (!selectedConferenceId && rows.length > 0) {
        setSelectedConferenceId(rows[0].id)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load registrations')
    } finally {
      setIsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadData])

  const loadSelectedConferenceDetails = useCallback(async () => {
    if (!appUser || !selectedConferenceId) {
      setSessions([])
      setAnnouncements([])
      setSubmissions([])
      setParticipantDocuments([])
      return
    }

    try {
      setDetailsLoading(true)
      const [sessionRows, announcementRows, submissionRows, documentRows] = await Promise.all([
        listConferenceSessions({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
        listConferenceAnnouncements({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
        listConferenceSubmissionsForParticipant({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
        listParticipantDocumentsForUser({
          firebaseUid: appUser.firebaseUid,
          conferenceId: selectedConferenceId,
        }),
      ])

      setSessions(sessionRows)
      setAnnouncements(announcementRows)
      setSubmissions(submissionRows)
      setParticipantDocuments(documentRows)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Failed to load programme details and updates',
      )
    } finally {
      setDetailsLoading(false)
    }
  }, [appUser, selectedConferenceId])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSelectedConferenceDetails()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadSelectedConferenceDetails])

  const stats = useMemo(() => {
    const registered = conferences.filter((item) => item.registrationStatus === 'registered').length
    const waitlisted = conferences.filter((item) => item.registrationStatus === 'waitlisted').length
    const checkedIn = conferences.filter((item) => item.registrationStatus === 'checked_in').length
    return { registered, waitlisted, checkedIn }
  }, [conferences])

  const filteredConferences = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    return conferences.filter((conference) => {
      const registrationState = conference.registrationStatus ?? 'not_registered'
      const matchesStatus = statusFilter === 'all' || registrationState === statusFilter
      const searchable = `${conference.title} ${conference.description ?? ''}`.toLowerCase()
      const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery)

      return matchesStatus && matchesQuery
    })
  }, [conferences, searchQuery, statusFilter])

  const onRegister = async (conferenceId: string) => {
    if (!appUser) return

    try {
      setError(null)
      setMessage(null)
      await registerForConference({ conferenceId, firebaseUid: appUser.firebaseUid })
      await loadData()
      setSelectedConferenceId(conferenceId)
      setMessage('Registration completed. You can now join sessions and send feedback.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to register')
    }
  }

  const onCancel = async (conferenceId: string) => {
    if (!appUser) return

    try {
      setError(null)
      setMessage(null)
      await cancelConferenceRegistration({ conferenceId, firebaseUid: appUser.firebaseUid })
      await loadData()
      setSelectedConferenceId(conferenceId)
      setMessage('Registration cancelled.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to cancel registration')
    }
  }

  const selectedConference = useMemo(
    () => conferences.find((conference) => conference.id === selectedConferenceId) ?? null,
    [conferences, selectedConferenceId],
  )

  const canSubmitFeedback =
    selectedConference?.registrationStatus === 'registered' ||
    selectedConference?.registrationStatus === 'checked_in'

  const onSubmitFeedback = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before submitting feedback.')
      return
    }

    if (!canSubmitFeedback) {
      setError('Register for this conference before submitting feedback.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      await submitParticipantFeedback({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        rating: feedbackRating,
        comments: feedbackComments,
      })
      setFeedbackComments('')
      setMessage('Feedback submitted successfully.')
    } catch (submitError) {
      setMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Failed to submit feedback')
    }
  }

  const onOpenManuscript = async (manuscriptPath: string | null) => {
    if (!manuscriptPath) {
      setError('No manuscript is available for this submission yet.')
      return
    }

    try {
      setError(null)
      const url = await getManuscriptSignedUrl(manuscriptPath)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : 'Failed to open manuscript.')
    }
  }

  const onOpenParticipantDocument = async (filePath: string) => {
    try {
      setError(null)
      const url = await getSupplementarySignedUrl(filePath)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : 'Failed to open document.')
    }
  }

  const onUploadParticipantDocument = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser || !selectedConferenceId) {
      setError('Select a conference before uploading a document.')
      return
    }

    if (!canSubmitFeedback) {
      setError('Register first before uploading participant documents.')
      return
    }

    if (!documentTitle.trim() || !documentFile) {
      setError('Provide both document title and file.')
      return
    }

    try {
      setError(null)
      setMessage(null)
      setIsUploadingDocument(true)
      await uploadParticipantDocument({
        firebaseUid: appUser.firebaseUid,
        conferenceId: selectedConferenceId,
        title: documentTitle.trim(),
        file: documentFile,
      })
      setDocumentTitle('')
      setDocumentFile(null)
      await loadSelectedConferenceDetails()
      setMessage('Participant document uploaded successfully.')
    } catch (uploadError) {
      setMessage(null)
      setError(uploadError instanceof Error ? uploadError.message : 'Failed to upload document.')
    } finally {
      setIsUploadingDocument(false)
    }
  }

  return (
    <ParticipantWorkspace
      title="My Registrations"
      subtitle="Register, access programme details, join sessions, receive updates, and provide feedback."
    >
      <div className="participant-portal">
      {error ? <p className="participant-alert participant-alert-error">{error}</p> : null}
      {message ? <p className="participant-alert participant-alert-success">{message}</p> : null}

      <section className="author-stats-grid reviewer-metrics-grid">
        <article className="stat-card stat-card-main">
          <p>Registered</p>
          <h2>{String(stats.registered).padStart(2, '0')}</h2>
        </article>
        <article className="stat-card">
          <p>Waitlisted</p>
          <h3>{String(stats.waitlisted).padStart(2, '0')}</h3>
        </article>
        <article className="stat-card">
          <p>Checked In</p>
          <h3>{String(stats.checkedIn).padStart(2, '0')}</h3>
        </article>
      </section>

      {isLoading ? <p className="muted">Loading conferences...</p> : null}

      <section className="recent-submissions participant-feed-section">
        <div className="row-head">
          <h3>Conference Registration Feed ({filteredConferences.length})</h3>
        </div>

        <div className="two-col-fields registration-filters">
          <label>
            Registration Status
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as
                    | 'all'
                    | 'not_registered'
                    | 'registered'
                    | 'waitlisted'
                    | 'checked_in'
                    | 'cancelled',
                )
              }
            >
              <option value="all">All</option>
              <option value="not_registered">Not registered</option>
              <option value="registered">Registered</option>
              <option value="waitlisted">Waitlisted</option>
              <option value="checked_in">Checked in</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>

          <label>
            Search
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by conference title"
            />
          </label>
        </div>

        <div className="manuscript-list">
          {filteredConferences.map((conference) => {
            const canRegister =
              conference.registrationStatus === null ||
              conference.registrationStatus === 'cancelled'

            return (
              <article
                key={conference.id}
                className={`manuscript-card registration-card ${selectedConferenceId === conference.id ? 'is-selected' : ''}`}
              >
                <div>
                  <span className={`status-chip status-${conference.status}`}>
                    {conference.status}
                  </span>
                  <h4>{conference.title}</h4>
                  <p>{conference.description ?? 'No description provided.'}</p>
                  <p>
                    Registration: {conference.registrationStatus ?? 'not registered'}
                  </p>
                </div>
                <div className="submission-actions registration-actions">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setSelectedConferenceId(conference.id)}
                  >
                    Programme
                  </button>
                  {canRegister ? (
                    <button className="btn btn-primary" onClick={() => void onRegister(conference.id)}>
                      Register
                    </button>
                  ) : (
                    <button className="btn btn-secondary" onClick={() => void onCancel(conference.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            )
          })}

          {!isLoading && filteredConferences.length === 0 ? (
            <article className="manuscript-card">
              <div>
                <span className="status-chip status-draft">empty</span>
                <h4>No conferences match your filters</h4>
                <p>Try changing status filter or search keywords.</p>
              </div>
            </article>
          ) : null}
        </div>
      </section>

      {selectedConference ? (
        <section className="submission-grid participant-details-grid">
          <article className="submission-main-card">
            <div className="submission-card-head">
              <h3>Programme Details</h3>
              <span>{selectedConference.title}</span>
            </div>

            <div className="manuscript-card conference-summary-card">
              <div>
                <p>
                  <strong>Conference Status:</strong> {selectedConference.status}
                </p>
                <p>
                  <strong>Registration:</strong> {selectedConference.registrationStatus ?? 'not registered'}
                </p>
                <p>{selectedConference.description ?? 'No conference description provided.'}</p>
              </div>
            </div>

            {detailsLoading ? <p className="muted">Loading sessions...</p> : null}

            <div className="manuscript-list">
              {sessions.map((session) => (
                <article key={session.id} className="manuscript-card">
                  <div>
                    <h4>{session.title}</h4>
                    <p>
                      {new Date(session.starts_at).toLocaleString()} -{' '}
                      {new Date(session.ends_at).toLocaleString()}
                    </p>
                    <p>
                      Mode: {session.online_link ? 'Online' : 'In person'}
                      {session.room ? ` • Room: ${session.room}` : ''}
                    </p>
                  </div>
                  <div className="submission-actions registration-actions">
                    {session.online_link ? (
                      <a
                        className="btn btn-primary"
                        href={session.online_link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Join Online
                      </a>
                    ) : (
                      <button
                        className="btn btn-secondary"
                        onClick={() =>
                          setMessage(`In-person session at ${session.room ?? 'TBA room'}.`)
                        }
                      >
                        Join In-Person
                      </button>
                    )}
                  </div>
                </article>
              ))}

              {!detailsLoading && sessions.length === 0 ? (
                <article className="manuscript-card">
                  <div>
                    <span className="status-chip status-draft">no sessions</span>
                    <h4>Programme not published yet</h4>
                    <p>Organizers will add session details soon.</p>
                  </div>
                </article>
              ) : null}
            </div>

            <div className="submission-card-head" style={{ marginTop: '1rem' }}>
              <h3>Author Submissions</h3>
              <span>{submissions.length}</span>
            </div>

            <div className="manuscript-list">
              {submissions.map((submission) => (
                <article key={submission.id} className="manuscript-card">
                  <div>
                    <span className={`status-chip status-${submission.status}`}>
                      {submission.status}
                    </span>
                    <h4>{submission.title}</h4>
                    <p>{submission.abstract}</p>
                    <p>
                      Submitted:{' '}
                      {submission.submitted_at
                        ? new Date(submission.submitted_at).toLocaleString()
                        : 'Not available'}
                    </p>
                  </div>
                  <div className="submission-actions registration-actions">
                    <button
                      className="btn btn-secondary"
                      onClick={() => void onOpenManuscript(submission.manuscript_path)}
                    >
                      Open Author Document
                    </button>
                  </div>
                </article>
              ))}

              {!detailsLoading && submissions.length === 0 ? (
                <article className="manuscript-card">
                  <div>
                    <span className="status-chip status-draft">no submissions</span>
                    <h4>No author submissions available</h4>
                    <p>Submissions become visible as organizers progress the review cycle.</p>
                  </div>
                </article>
              ) : null}
            </div>
          </article>

          <aside className="submission-side-col participant-side-stack">
            <article className="tip-card participant-panel">
              <h4>Latest Updates</h4>
              {detailsLoading ? <p className="muted">Loading updates...</p> : null}
              {announcements.length === 0 && !detailsLoading ? (
                <p>No updates yet.</p>
              ) : null}
              <ul className="participant-list">
                {announcements.slice(0, 5).map((announcement) => (
                  <li key={announcement.id} style={{ marginBottom: '0.6rem' }}>
                    <strong>{announcement.title}</strong>
                    <p>{announcement.body}</p>
                  </li>
                ))}
              </ul>
            </article>

            <article className="tip-card participant-panel">
              <h4>Participant Feedback</h4>
              <form onSubmit={onSubmitFeedback} className="participant-form-grid">
                <label>
                  Rating
                  <select
                    value={feedbackRating}
                    onChange={(event) => setFeedbackRating(Number(event.target.value))}
                  >
                    <option value={5}>5 - Excellent</option>
                    <option value={4}>4 - Good</option>
                    <option value={3}>3 - Average</option>
                    <option value={2}>2 - Needs improvement</option>
                    <option value={1}>1 - Poor</option>
                  </select>
                </label>
                <label>
                  Comments
                  <textarea
                    rows={4}
                    value={feedbackComments}
                    onChange={(event) => setFeedbackComments(event.target.value)}
                    placeholder="Share your experience"
                  />
                </label>
                <button className="btn btn-primary" type="submit" disabled={!canSubmitFeedback}>
                  Submit Feedback
                </button>
              </form>
              {!canSubmitFeedback ? (
                <p className="muted" style={{ marginTop: '0.5rem' }}>
                  Register first to provide feedback.
                </p>
              ) : null}
            </article>

            <article className="tip-card participant-panel">
              <h4>My Conference Documents</h4>
              <form onSubmit={onUploadParticipantDocument} className="participant-form-grid">
                <label>
                  Document Title
                  <input
                    value={documentTitle}
                    onChange={(event) => setDocumentTitle(event.target.value)}
                    placeholder="e.g., Notes, poster, supporting file"
                  />
                </label>
                <label>
                  Upload File
                  <input
                    type="file"
                    onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)}
                  />
                </label>
                <button className="btn btn-primary" type="submit" disabled={isUploadingDocument}>
                  {isUploadingDocument ? 'Uploading...' : 'Upload Document'}
                </button>
              </form>

              <div className="manuscript-list participant-documents-list">
                {participantDocuments.map((doc) => (
                  <article key={doc.id} className="manuscript-card">
                    <div>
                      <h4>{doc.title}</h4>
                      <p>{new Date(doc.created_at).toLocaleString()}</p>
                    </div>
                    <button
                      className="btn btn-secondary"
                      onClick={() => void onOpenParticipantDocument(doc.file_path)}
                    >
                      Open Document
                    </button>
                  </article>
                ))}
                {!detailsLoading && participantDocuments.length === 0 ? (
                  <p className="muted">No participant documents uploaded yet.</p>
                ) : null}
              </div>
            </article>
          </aside>
        </section>
      ) : null}
      </div>
    </ParticipantWorkspace>
  )
}
