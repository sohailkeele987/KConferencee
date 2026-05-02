import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { RoleSwitchButton } from '../components/auth/RoleSwitchButton'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { ParticipantWorkspace } from '../components/layout/ParticipantWorkspace'
import { ReviewerWorkspace } from '../components/layout/ReviewerWorkspace'
import { SubmissionDetailPanel } from '../components/layout/SubmissionDetailPanel'
import { useAuth } from '../hooks/useAuth'
import {
  createConference,
  listConferences,
  listConferencesForUser,
  updateConferenceStatus,
} from '../services/conferenceService'
import { listReviewAssignments } from '../services/reviewService'
import { listSubmissionsEnriched } from '../services/submissionService'
import { SubmissionStatusBadge } from '../components/layout/SubmissionStatusBadge'
import type { AppRole } from '../types/auth'
import type { Conference, ConferenceStatus, ReviewAssignment, Submission } from '../types/domain'

const cards = [
  {
    title: 'Organizer Suite',
    text: 'Configure conference dates, tracks, rubrics, deadlines, and session schedules.',
  },
  {
    title: 'Author Workflow',
    text: 'Submit papers and supplementary files with deadline lock and status tracking.',
  },
  {
    title: 'Reviewer Portal',
    text: 'Complete assigned rubric-based reviews and declare conflict of interest.',
  },
  {
    title: 'Participant Experience',
    text: 'Register for events, follow announcements, and check in to sessions.',
  },
]

const actionMap: Record<AppRole, Array<{ label: string; to: string }>> = {
  admin: [
    { label: 'Open Dashboard', to: '/app/dashboard' },
    { label: 'Manage Conferences', to: '/app/conferences' },
    { label: 'View Reports', to: '/app/reports' },
    { label: 'Admin Controls', to: '/app/admin' },
  ],
  organizer: [
    { label: 'Manage Conferences', to: '/app/conferences' },
    { label: 'Handle Submissions', to: '/app/submissions' },
    { label: 'Publish Decisions', to: '/app/decisions' },
    { label: 'View Reports', to: '/app/reports' },
  ],
  author: [
    { label: 'Open Submissions', to: '/app/submissions' },
    { label: 'Go to Dashboard', to: '/app/dashboard' },
  ],
  reviewer: [
    { label: 'Open Reviews', to: '/app/reviews' },
    { label: 'Go to Dashboard', to: '/app/dashboard' },
  ],
  speaker: [{ label: 'Go to Dashboard', to: '/app/dashboard' }],
  attendee: [{ label: 'Go to Dashboard', to: '/app/dashboard' }],
}

export const DashboardPage = () => {
  const { appUser, signOutUser } = useAuth()
  const actions = actionMap[appUser?.role ?? 'attendee']

  const [rows, setRows] = useState<Submission[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [conferences, setConferences] = useState<Conference[]>([])
  const [conferenceTitle, setConferenceTitle] = useState('')
  const [conferenceDescription, setConferenceDescription] = useState('')
  const [conferenceStartAt, setConferenceStartAt] = useState('')
  const [conferenceEndAt, setConferenceEndAt] = useState('')
  const [conferenceStatus, setConferenceStatus] = useState<ConferenceStatus>('draft')
  const [organizerError, setOrganizerError] = useState<string | null>(null)
  const [organizerLoading, setOrganizerLoading] = useState(false)
  const [reviewerAssignments, setReviewerAssignments] = useState<ReviewAssignment[]>([])
  const [reviewerLoading, setReviewerLoading] = useState(false)
  const [reviewerError, setReviewerError] = useState<string | null>(null)
  const [participantConferences, setParticipantConferences] = useState<Conference[]>([])
  const [participantLoading, setParticipantLoading] = useState(false)
  const [participantError, setParticipantError] = useState<string | null>(null)
  const [detailSubmissionId, setDetailSubmissionId] = useState<string | null>(null)

  const loadAuthorData = useCallback(async () => {
    if (!appUser || appUser.role !== 'author') return

    try {
      setIsLoading(true)
      setError(null)
      const submissions = await listSubmissionsEnriched({ firebaseUid: appUser.firebaseUid })
      setRows(submissions)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }, [appUser])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAuthorData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadAuthorData])

  const loadOrganizerData = useCallback(async () => {
    if (!appUser || appUser.role !== 'organizer') return

    try {
      setOrganizerLoading(true)
      setOrganizerError(null)
      const data = await listConferencesForUser(appUser.firebaseUid, appUser.id)
      const organizerOwnedConferences = data.filter((conference) => conference.created_by === appUser.id)
      setConferences(organizerOwnedConferences)
    } catch (loadError) {
      setOrganizerError(
        loadError instanceof Error ? loadError.message : 'Failed to load conferences',
      )
    } finally {
      setOrganizerLoading(false)
    }
  }, [appUser])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrganizerData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadOrganizerData])

  const loadReviewerData = useCallback(async () => {
    if (!appUser || appUser.role !== 'reviewer') return

    try {
      setReviewerLoading(true)
      setReviewerError(null)
      const assignments = await listReviewAssignments({
        firebaseUid: appUser.firebaseUid,
        reviewerId: appUser.id,
      })
      setReviewerAssignments(assignments)
    } catch (loadError) {
      setReviewerError(
        loadError instanceof Error ? loadError.message : 'Failed to load reviewer assignments',
      )
    } finally {
      setReviewerLoading(false)
    }
  }, [appUser])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadReviewerData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadReviewerData])

  const loadParticipantData = useCallback(async () => {
    if (!appUser || (appUser.role !== 'attendee' && appUser.role !== 'speaker')) return

    try {
      setParticipantLoading(true)
      setParticipantError(null)
      const allConferences = await listConferences()
      const visibleConferences = allConferences.filter((conference) => conference.status !== 'draft')
      setParticipantConferences(visibleConferences)
    } catch (loadError) {
      setParticipantError(
        loadError instanceof Error ? loadError.message : 'Failed to load conferences',
      )
    } finally {
      setParticipantLoading(false)
    }
  }, [appUser])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadParticipantData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadParticipantData])

  const stats = useMemo(() => {
    const total = rows.length
    const underReview = rows.filter((row) => row.status === 'under_review').length
    const accepted = rows.filter((row) => row.status === 'accepted').length
    return { total, underReview, accepted }
  }, [rows])

  const organizerStats = useMemo(() => {
    const total = conferences.length
    const published = conferences.filter((item) => item.status === 'published').length
    const ongoing = conferences.filter((item) => item.status === 'ongoing').length
    return { total, published, ongoing }
  }, [conferences])

  const reviewerStats = useMemo(() => {
    const total = reviewerAssignments.length
    const recused = reviewerAssignments.filter((item) => item.is_recused).length
    const conflicts = reviewerAssignments.filter((item) => item.conflict_declared).length
    const active = reviewerAssignments.filter((item) => !item.is_recused).length
    const submitted = reviewerAssignments.filter((item) => !!item.review_submitted_at).length
    const pending = active - submitted
    return { total, recused, conflicts, active, submitted, pending }
  }, [reviewerAssignments])

  const participantStats = useMemo(() => {
    const total = participantConferences.length
    const published = participantConferences.filter((item) => item.status === 'published').length
    const ongoing = participantConferences.filter((item) => item.status === 'ongoing').length
    const completed = participantConferences.filter((item) => item.status === 'completed').length
    return { total, published, ongoing, completed }
  }, [participantConferences])

  const onCreateConference = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser) {
      setOrganizerError('Please sign in before creating a conference.')
      return
    }

    try {
      setOrganizerError(null)
      await createConference({
        firebaseUid: appUser.firebaseUid,
        title: conferenceTitle,
        description: conferenceDescription,
        startAt: conferenceStartAt,
        endAt: conferenceEndAt,
        status: conferenceStatus,
      })

      setConferenceTitle('')
      setConferenceDescription('')
      setConferenceStartAt('')
      setConferenceEndAt('')
      setConferenceStatus('draft')
      await loadOrganizerData()
    } catch (submitError) {
      setOrganizerError(
        submitError instanceof Error ? submitError.message : 'Failed to create conference',
      )
    }
  }

  const onChangeConferenceStatus = async (
    conferenceId: string,
    nextStatus: ConferenceStatus,
  ) => {
    try {
      setOrganizerError(null)
      if (!appUser) {
        setOrganizerError('Please sign in to update conference status.')
        return
      }

      await updateConferenceStatus({
        firebaseUid: appUser.firebaseUid,
        conferenceId,
        status: nextStatus,
      })
      await loadOrganizerData()
    } catch (statusError) {
      setOrganizerError(
        statusError instanceof Error ? statusError.message : 'Failed to update conference status',
      )
    }
  }

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Organizer Dashboard"
        subtitle="Create, publish, and track conferences, then coordinate submission operations."
      >
        <section className="author-stats-grid">
              <article className="stat-card stat-card-main">
                <p>Total Conferences</p>
                <h2>{String(organizerStats.total).padStart(2, '0')}</h2>
                <small>Program management workspace</small>
              </article>
              <article className="stat-card">
                <p>Published</p>
                <h3>{String(organizerStats.published).padStart(2, '0')}</h3>
              </article>
              <article className="stat-card">
                <p>Ongoing</p>
                <h3>{String(organizerStats.ongoing).padStart(2, '0')}</h3>
              </article>
        </section>

        {organizerError ? <p className="author-error">{organizerError}</p> : null}

        <section className="submission-grid">
          <form className="submission-main-card" onSubmit={onCreateConference}>
                <div className="submission-card-head">
                  <h3>Create Conference</h3>
                  <span>Organizer</span>
                </div>

                <label>
                  Conference Title
                  <input
                    required
                    value={conferenceTitle}
                    onChange={(event) => setConferenceTitle(event.target.value)}
                    placeholder="KConference 2026"
                  />
                </label>

                <label>
                  Description
                  <textarea
                    required
                    rows={4}
                    value={conferenceDescription}
                    onChange={(event) => setConferenceDescription(event.target.value)}
                    placeholder="Describe tracks, target audience, and scope"
                  />
                </label>

                <div className="two-col-fields">
                  <label>
                    Start
                    <input
                      required
                      type="datetime-local"
                      value={conferenceStartAt}
                      onChange={(event) => setConferenceStartAt(event.target.value)}
                    />
                  </label>
                  <label>
                    End
                    <input
                      required
                      type="datetime-local"
                      value={conferenceEndAt}
                      onChange={(event) => setConferenceEndAt(event.target.value)}
                    />
                  </label>
                </div>

                <label>
                  Initial Status
                  <select
                    value={conferenceStatus}
                    onChange={(event) =>
                      setConferenceStatus(event.target.value as ConferenceStatus)
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>

                <div className="submission-actions">
                  <button className="btn btn-primary" type="submit" disabled={organizerLoading}>
                    {organizerLoading ? 'Saving...' : 'Create Conference'}
                  </button>
                </div>
          </form>

          <aside className="submission-side-col">
            <article className="tip-card">
                  <h4>Author Handoff</h4>
                  <p>
                    After publishing a conference, ask authors to open the submission center and
                    submit manuscripts to the new event.
                  </p>
                  <Link to="/app/submissions" className="full-history-btn">
                    Open Submission Center
                  </Link>
            </article>
          </aside>
        </section>

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Conference List</h3>
            <Link to="/app/conferences">Manage All</Link>
          </div>

          {organizerLoading ? <p className="muted">Loading conferences...</p> : null}

          <div className="manuscript-list">
            {conferences.map((conference) => (
              <article key={conference.id} className="manuscript-card">
                <div>
                  <span className={`status-chip status-${conference.status}`}>
                    {conference.status}
                  </span>
                  <h4>{conference.title}</h4>
                  <p>{conference.description ?? 'No description provided.'}</p>
                </div>
                <div>
                  <select
                    value={conference.status}
                    onChange={(event) =>
                      void onChangeConferenceStatus(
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
              </article>
            ))}

            {!organizerLoading && conferences.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">no conferences yet</span>
                  <h4>Create your first conference</h4>
                  <p>Use the form above to create and publish the event.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </OrganizerWorkspace>
    )
  }

  if (appUser?.role === 'reviewer') {
    return (
      <ReviewerWorkspace
        title="Reviewer Dashboard"
        subtitle="Track your review assignments, conflicts, and active evaluation workload."
      >
        {reviewerError ? <p className="author-error">{reviewerError}</p> : null}

        <section className="author-stats-grid reviewer-metrics-grid">
          <article className="stat-card stat-card-main">
            <p>Total Assignments</p>
            <h2>{String(reviewerStats.total).padStart(2, '0')}</h2>
            <small>Current review workload</small>
          </article>
          <article className="stat-card">
            <p>Reviews Submitted</p>
            <h3>{String(reviewerStats.submitted).padStart(2, '0')}</h3>
          </article>
          <article className="stat-card">
            <p>Pending Review</p>
            <h3>{String(reviewerStats.pending).padStart(2, '0')}</h3>
          </article>
          <article className="stat-card">
            <p>Recused</p>
            <h3>{String(reviewerStats.recused).padStart(2, '0')}</h3>
          </article>
        </section>

        {reviewerLoading ? <p className="muted">Loading assignments...</p> : null}

        <section className="recent-submissions">
          <div className="row-head">
            <h3>My Assignments</h3>
            <Link to="/app/reviews">Open Review Desk</Link>
          </div>
          <div className="manuscript-list">
            {reviewerAssignments.map((assignment) => (
              <article key={assignment.id} className="manuscript-card">
                <div>
                  <span
                    className={`status-chip ${
                      assignment.is_recused
                        ? 'status-rejected'
                        : assignment.conflict_declared
                          ? 'status-under_review'
                          : 'status-submitted'
                    }`}
                  >
                    {assignment.is_recused
                      ? 'recused'
                      : assignment.conflict_declared
                        ? 'conflict declared'
                        : 'active'}
                  </span>
                  <h4>{assignment.submission_title ?? `Assignment ${assignment.id.slice(0, 8)}`}</h4>
                  <p>Submission {assignment.submission_id.slice(0, 8)}</p>
                  <p>
                    Review: {assignment.review_submitted_at ? 'submitted' : 'pending'}
                    {assignment.review_recommendation
                      ? ` • ${assignment.review_recommendation}`
                      : ''}
                  </p>
                </div>
              </article>
            ))}

            {!reviewerLoading && reviewerAssignments.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No assignments available</h4>
                  <p>Organizer assignments will appear here.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </ReviewerWorkspace>
    )
  }

  if (appUser?.role === 'author') {
    return (
      <div className="author-layout">
        <aside className="author-sidebar">
          <div className="author-brand">
            <div className="logo-dot">KC</div>
            <div>
              <h1>KConference</h1>
              <p>Academic Portal</p>
            </div>
          </div>

          <Link className="author-new-btn" to="/app/submissions">
            New Submission
          </Link>

          <nav className="author-side-nav">
            <NavLink to="/app/dashboard" end>
              Overview
            </NavLink>
            <NavLink to="/app/submissions">My Submissions</NavLink>
            <NavLink to="/app/reviews">Peer Reviews</NavLink>
          </nav>

          <button className="author-help-link" onClick={signOutUser}>
            Sign out
          </button>
        </aside>

        <section className="author-main">
          <header className="author-topbar">
            <nav>
              <NavLink to="/app/dashboard" end>
                Dashboard
              </NavLink>
              <NavLink to="/app/submissions">Manuscripts</NavLink>
              <NavLink to="/app/reviews">Reviews</NavLink>
            </nav>
            <div className="topbar-user-group">
              <div className="author-user-pill">{appUser.fullName}</div>
              <RoleSwitchButton />
            </div>
          </header>

          <div className="author-content">
            <section className="author-stats-grid">
              <article className="stat-card stat-card-main">
                <p>Total Submissions</p>
                <h2>{String(stats.total).padStart(2, '0')}</h2>
                <small>Active submission cycle</small>
              </article>
              <article className="stat-card">
                <p>Under Review</p>
                <h3>{String(stats.underReview).padStart(2, '0')}</h3>
              </article>
              <article className="stat-card">
                <p>Accepted</p>
                <h3>{String(stats.accepted).padStart(2, '0')}</h3>
              </article>
            </section>

            <section className="author-grid">
              <div>
                <div className="row-head">
                  <h3>My Manuscripts</h3>
                  <Link to="/app/submissions">View All</Link>
                </div>

                {isLoading ? <p className="muted">Loading manuscripts...</p> : null}
                {error ? <p className="author-error">{error}</p> : null}

                <div className="manuscript-list">
                  {rows.slice(0, 5).map((row) => (
                    <article key={row.id} className="manuscript-card">
                      <div>
                        <SubmissionStatusBadge submission={row} />
                        <h4>{row.title}</h4>
                        <p>Last modified: {new Date(row.created_at).toLocaleDateString()}</p>
                        {(row.review_count ?? 0) > 0 ? (
                          <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                            {row.submitted_review_count ?? 0} of {row.review_count} review(s) received
                          </p>
                        ) : null}
                      </div>
                      <button
                        className="details-btn"
                        onClick={() => setDetailSubmissionId(row.id)}
                      >
                        View Details
                      </button>
                    </article>
                  ))}

                  {!isLoading && rows.length === 0 ? (
                    <article className="manuscript-card">
                      <div>
                        <span className="status-chip status-draft">start here</span>
                        <h4>No submissions yet</h4>
                        <p>Create your first manuscript submission.</p>
                      </div>
                      <Link to="/app/submissions" className="details-btn">
                        New Submission
                      </Link>
                    </article>
                  ) : null}
                </div>
              </div>

              <aside className="activity-panel">
                <h3>Recent Activity</h3>
                <ul>
                  <li>
                    <strong>Profile synced</strong>
                    <span>Your account is linked with Google OAuth.</span>
                  </li>
                  <li>
                    <strong>Role active</strong>
                    <span>Current workspace role: author.</span>
                  </li>
                  <li>
                    <strong>Submission queue</strong>
                    <span>{stats.total} manuscript(s) available.</span>
                  </li>
                </ul>
                <Link to="/app/submissions" className="full-history-btn">
                  Open Submission Center
                </Link>
              </aside>
            </section>
          </div>
        </section>

        {detailSubmissionId && appUser ? (
          <SubmissionDetailPanel
            submissionId={detailSubmissionId}
            firebaseUid={appUser.firebaseUid}
            onClose={() => setDetailSubmissionId(null)}
          />
        ) : null}
      </div>
    )
  }

  if (appUser?.role === 'attendee' || appUser?.role === 'speaker') {
    return (
      <ParticipantWorkspace
        title="Participant Dashboard"
        subtitle="Discover published conferences, track ongoing events, and stay updated with program activity."
      >
        {participantError ? <p className="author-error">{participantError}</p> : null}

        <section className="author-stats-grid reviewer-metrics-grid">
          <article className="stat-card stat-card-main">
            <p>Visible Conferences</p>
            <h2>{String(participantStats.total).padStart(2, '0')}</h2>
            <small>Published and ongoing events</small>
          </article>
          <article className="stat-card">
            <p>Published</p>
            <h3>{String(participantStats.published).padStart(2, '0')}</h3>
          </article>
          <article className="stat-card">
            <p>Ongoing</p>
            <h3>{String(participantStats.ongoing).padStart(2, '0')}</h3>
          </article>
          <article className="stat-card">
            <p>Completed</p>
            <h3>{String(participantStats.completed).padStart(2, '0')}</h3>
          </article>
        </section>

        {participantLoading ? <p className="muted">Loading conferences...</p> : null}

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Conference Feed</h3>
            <Link to="/app/registrations">Open Registrations</Link>
          </div>
          <div className="manuscript-list">
            {participantConferences.map((conference) => (
              <article key={conference.id} className="manuscript-card">
                <div>
                  <span className={`status-chip status-${conference.status}`}>
                    {conference.status}
                  </span>
                  <h4>{conference.title}</h4>
                  <p>{conference.description ?? 'No description provided.'}</p>
                </div>
              </article>
            ))}

            {!participantLoading && participantConferences.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No visible conferences yet</h4>
                  <p>Organizers will publish conference programs here.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </ParticipantWorkspace>
    )
  }

  return (
    <section className="grid-2">
      <article className="panel">
        <h2>Welcome, {appUser?.fullName}</h2>
        <p className="muted">
          This first implementation includes auth/routing foundations and role-aware
          workspace sections. Feature forms and Supabase data mutations are now
          ready for the next increments.
        </p>
      </article>
      <article className="panel">
        <h2>Current Role</h2>
        <p>
          <span className="badge">{appUser?.role}</span>
        </p>
      </article>
      <article className="panel">
        <h2>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {actions.map((action) => (
            <Link className="btn" to={action.to} key={action.label}>
              {action.label}
            </Link>
          ))}
        </div>
      </article>
      {cards.map((card) => (
        <article className="panel" key={card.title}>
          <h3>{card.title}</h3>
          <p className="muted">{card.text}</p>
        </article>
      ))}
    </section>
  )
}
