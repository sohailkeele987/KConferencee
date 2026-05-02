import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { RoleSwitchButton } from '../components/auth/RoleSwitchButton'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { useAuth } from '../hooks/useAuth'
import { listMembersByRole, type RoleMember } from '../services/userService'
import { listConferencesForUser } from '../services/conferenceService'
import {
  assignReviewer,
  createSubmission,
  listSubmissionsEnriched,
  uploadSubmissionFile,
} from '../services/submissionService'
import { SubmissionStatusBadge } from '../components/layout/SubmissionStatusBadge'
import type { Conference, Submission } from '../types/domain'

export const SubmissionsPage = () => {
  const { appUser, signOutUser } = useAuth()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [conferences, setConferences] = useState<Conference[]>([])
  const [selectedConferenceId, setSelectedConferenceId] = useState('')
  const [selectedSubmissionId, setSelectedSubmissionId] = useState('')
  const [selectedReviewerId, setSelectedReviewerId] = useState('')
  const [reviewers, setReviewers] = useState<RoleMember[]>([])
  const [title, setTitle] = useState('')
  const [abstract, setAbstract] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [language, setLanguage] = useState('English (US)')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadData = useCallback(async () => {
    if (!appUser) {
      setConferences([])
      setSubmissions([])
      setReviewers([])
      return
    }

    try {
      setIsLoading(true)
      setError(null)
      const [conferenceRows, submissionRows] = await Promise.all([
        listConferencesForUser(appUser.firebaseUid, appUser.id),
        listSubmissionsEnriched({ firebaseUid: appUser.firebaseUid }),
      ])
      const visibleConferences =
        appUser.role === 'organizer'
          ? conferenceRows.filter((conference) => conference.created_by === appUser.id)
          : conferenceRows
      const shouldLoadReviewers = appUser?.role === 'organizer' || appUser?.role === 'admin'
      const reviewerRows = shouldLoadReviewers ? await listMembersByRole('reviewer') : []

      setConferences(visibleConferences)
      setSubmissions(submissionRows)
      setReviewers(reviewerRows)
      if (!selectedConferenceId && visibleConferences.length > 0) {
        setSelectedConferenceId(visibleConferences[0].id)
      }
      if (!selectedSubmissionId && submissionRows.length > 0) {
        setSelectedSubmissionId(submissionRows[0].id)
      }
      if (!selectedReviewerId && reviewerRows.length > 0) {
        setSelectedReviewerId(reviewerRows[0].id)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load submissions')
    } finally {
      setIsLoading(false)
    }
  }, [appUser, selectedConferenceId, selectedReviewerId, selectedSubmissionId])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadData])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser) {
      setError('Please sign in to submit a paper.')
      return
    }

    if (!selectedConferenceId) {
      setError('Please select a conference.')
      return
    }

    try {
      setError(null)
      setSuccessMessage(null)
      const submission = await createSubmission({
        conferenceId: selectedConferenceId,
        title,
        abstract,
        firebaseUid: appUser.firebaseUid,
      })

      if (file) {
        await uploadSubmissionFile({
          submissionId: submission.id,
          uploadedBy: appUser.id,
          firebaseUid: appUser.firebaseUid,
          file,
        })
      }

      setTitle('')
      setAbstract('')
      setFile(null)
      await loadData()
    } catch (submitError) {
      setSuccessMessage(null)
      setError(submitError instanceof Error ? submitError.message : 'Submission failed')
    }
  }

  const handleAssignReviewer = async () => {
    if (!appUser) {
      setError('Please sign in to assign reviewers.')
      return
    }

    if (!selectedSubmissionId || !selectedReviewerId) {
      setError('Choose both submission and reviewer.')
      return
    }

    try {
      setError(null)
      await assignReviewer({
        submissionId: selectedSubmissionId,
        reviewerId: selectedReviewerId,
        assignedBy: appUser.id,
        firebaseUid: appUser.firebaseUid,
      })
      setSuccessMessage('Sent to reviewer.')
    } catch (assignError) {
      setSuccessMessage(null)
      setError(assignError instanceof Error ? assignError.message : 'Reviewer assignment failed')
    }
  }

  const handleAutoAssign = async () => {
    if (reviewers.length === 0) {
      setError('No reviewer accounts found.')
      return
    }

    const randomReviewer = reviewers[Math.floor(Math.random() * reviewers.length)]
    setSelectedReviewerId(randomReviewer.id)
    try {
      if (!selectedSubmissionId || !appUser) {
        setError('Select a submission before auto-assignment.')
        setSuccessMessage(null)
        return
      }

      await assignReviewer({
        submissionId: selectedSubmissionId,
        reviewerId: randomReviewer.id,
        assignedBy: appUser.id,
        firebaseUid: appUser.firebaseUid,
      })
      setError(null)
      setSuccessMessage('Sent to reviewer.')
    } catch (assignError) {
      setSuccessMessage(null)
      setError(assignError instanceof Error ? assignError.message : 'Auto-assignment failed')
    }
  }

  const wordCount = useMemo(() => {
    return abstract
      .trim()
      .split(/\s+/)
      .filter(Boolean).length
  }, [abstract])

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

        <main className="author-main">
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

          <section className="submission-canvas">
            <div className="submission-page-header">
              <h2>New Submission</h2>
              <p>
                Contribute your research to KConference proceedings. Complete metadata,
                attach your manuscript PDF, then submit.
              </p>
            </div>

            <div className="submission-stepper">
              <div className="step-item is-active">
                <span>1</span>
                <p>General Info</p>
              </div>
              <div className="step-line" />
              <div className="step-item is-muted">
                <span>2</span>
                <p>Authors</p>
              </div>
              <div className="step-line" />
              <div className="step-item is-muted">
                <span>3</span>
                <p>File Upload</p>
              </div>
            </div>

            {error ? <p className="author-error">{error}</p> : null}

            <div className="submission-grid">
              <form className="submission-main-card" onSubmit={handleSubmit}>
                <div className="submission-card-head">
                  <h3>Step 1: General Information</h3>
                  <span>Part 1/3</span>
                </div>

                <label>
                  Manuscript Title
                  <input
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Enter full research paper title"
                  />
                </label>

                <div className="two-col-fields">
                  <label>
                    Conference
                    <select
                      value={selectedConferenceId}
                      onChange={(event) => setSelectedConferenceId(event.target.value)}
                      required
                    >
                      {conferences.length === 0 ? (
                        <option value="">No conference available</option>
                      ) : null}
                      {conferences.map((conference) => (
                        <option key={conference.id} value={conference.id}>
                          {conference.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Language
                    <select
                      value={language}
                      onChange={(event) => setLanguage(event.target.value)}
                    >
                      <option>English (US)</option>
                      <option>English (UK)</option>
                      <option>German</option>
                      <option>French</option>
                    </select>
                  </label>
                </div>

                <label>
                  Abstract
                  <textarea
                    required
                    rows={7}
                    value={abstract}
                    onChange={(event) => setAbstract(event.target.value)}
                    placeholder="Provide a concise summary of goals, methodology, and findings"
                  />
                </label>
                <p className="word-count">Word count: {wordCount} / 500</p>

                <div className="submission-actions">
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={isLoading || conferences.length === 0}
                  >
                    {isLoading ? 'Submitting...' : 'Next: Authors'}
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={() => setError('Draft save will be enabled in the next increment.')}>
                    Save Draft
                  </button>
                </div>
              </form>

              <aside className="submission-side-col">
                <article className="upload-card">
                  <h4>Upload Manuscript</h4>
                  <p>PDF only. Max file size: 25MB.</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    style={{ display: 'none' }}
                  />
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Browse Files
                  </button>
                  <div className="upload-progress">
                    <div>
                      <span>{file?.name ?? 'No file selected'}</span>
                      <span>{file ? '100%' : '0%'}</span>
                    </div>
                    <div className="bar">
                      <span style={{ width: file ? '100%' : '0%' }} />
                    </div>
                  </div>
                </article>

                <article className="tip-card">
                  <h4>Submission Tip</h4>
                  <p>
                    Ensure your abstract highlights novelty and measurable impact.
                    Reviewers use this section to prioritize detailed reading.
                  </p>
                </article>
              </aside>
            </div>

            <section className="recent-submissions">
              <div className="row-head">
                <h3>My Recent Manuscripts</h3>
                <Link to="/app/dashboard">Back to Dashboard</Link>
              </div>
              <div className="manuscript-list">
                {submissions.slice(0, 4).map((submission) => (
                  <article key={submission.id} className="manuscript-card">
                    <div>
                      <SubmissionStatusBadge submission={submission} />
                      <h4>{submission.title}</h4>
                      <p>
                        Last modified: {new Date(submission.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </section>
        </main>
      </div>
    )
  }

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Submission Operations"
        subtitle="Monitor all manuscripts, assign reviewers, and coordinate the review pipeline."
      >
        {isLoading ? <p className="muted">Loading submissions...</p> : null}
        {error ? <p className="author-error">{error}</p> : null}
        {successMessage ? <p className="muted">{successMessage}</p> : null}

        <section className="submission-grid">
          <article className="submission-main-card">
            <div className="submission-card-head">
              <h3>Assign Reviewer</h3>
              <span>Organizer</span>
            </div>

            <label>
              Submission
              <select
                value={selectedSubmissionId}
                onChange={(event) => setSelectedSubmissionId(event.target.value)}
              >
                {submissions.map((submission) => (
                  <option key={submission.id} value={submission.id}>
                    {submission.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Reviewer
              <select
                value={selectedReviewerId}
                onChange={(event) => setSelectedReviewerId(event.target.value)}
              >
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.fullName} ({reviewer.email})
                  </option>
                ))}
              </select>
            </label>

            <div className="submission-actions">
              <button className="btn btn-primary" onClick={() => void handleAssignReviewer()}>
                Assign Reviewer
              </button>
              <button className="btn btn-secondary" onClick={() => void handleAutoAssign()}>
                Auto Assign
              </button>
            </div>
          </article>

          <aside className="submission-side-col">
            <article className="tip-card">
              <h4>Workflow Tip</h4>
              <p>
                Prioritize under-review submissions and distribute workload evenly across the
                reviewer pool.
              </p>
            </article>
          </aside>
        </section>

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Submission Queue</h3>
          </div>
          <div className="manuscript-list">
            {submissions.map((submission) => (
              <article key={submission.id} className="manuscript-card">
                <div>
                  <SubmissionStatusBadge submission={submission} />
                  <h4>{submission.title}</h4>
                  <p>{submission.abstract}</p>
                  {(submission.review_count ?? 0) > 0 ? (
                    <p style={{ marginTop: '0.3rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                      Reviews: {submission.submitted_review_count ?? 0} of {submission.review_count} submitted
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
            {!isLoading && submissions.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No submissions yet</h4>
                  <p>Authors can start submitting once conferences are published.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </OrganizerWorkspace>
    )
  }

  return (
    <section className="grid-2">
      {appUser?.role === 'admin' ? (
        <article className="panel">
          <h2>Author: Submit Paper</h2>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.7rem' }}>
            <label>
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
            <input
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Paper title"
            />
            <textarea
              required
              rows={5}
              value={abstract}
              onChange={(event) => setAbstract(event.target.value)}
              placeholder="Paper abstract"
            />
            <label>
              Manuscript (PDF)
              <input
                type="file"
                accept="application/pdf"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <button className="btn btn-primary" type="submit">
              Submit Paper
            </button>
          </form>
        </article>
      ) : null}

      <article className="panel">
        <h2>Submission Queue</h2>
        {isLoading ? <p className="muted">Loading submissions...</p> : null}
        {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}
        {successMessage ? <p className="muted">{successMessage}</p> : null}

        {appUser?.role === 'admin' ? (
          <div className="panel" style={{ marginBottom: '0.8rem' }}>
            <h3>Organizer: Assign Reviewer</h3>
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              <label>
                Submission
                <select
                  value={selectedSubmissionId}
                  onChange={(event) => setSelectedSubmissionId(event.target.value)}
                >
                  {submissions.map((submission) => (
                    <option key={submission.id} value={submission.id}>
                      {submission.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Reviewer
                <select
                  value={selectedReviewerId}
                  onChange={(event) => setSelectedReviewerId(event.target.value)}
                >
                  {reviewers.map((reviewer) => (
                    <option key={reviewer.id} value={reviewer.id}>
                      {reviewer.fullName} ({reviewer.email})
                    </option>
                  ))}
                </select>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => void handleAssignReviewer()}>
                  Assign Reviewer
                </button>
                <button className="btn btn-secondary" onClick={() => void handleAutoAssign()}>
                  Auto Assign Random Reviewer
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div style={{ display: 'grid', gap: '0.7rem' }}>
          {submissions.map((submission) => (
            <article
              key={submission.id}
              style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '0.8rem' }}
            >
              <strong>{submission.title}</strong>
              <p className="muted" style={{ margin: '0.3rem 0' }}>
                {submission.abstract}
              </p>
              <span className="badge">{submission.status}</span>
            </article>
          ))}
          {!isLoading && submissions.length === 0 ? (
            <p className="muted">No submissions yet.</p>
          ) : null}
        </div>
      </article>
    </section>
  )
}
