import { useCallback, useEffect, useMemo, useState } from 'react'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { ReviewerWorkspace } from '../components/layout/ReviewerWorkspace'
import { useAuth } from '../hooks/useAuth'
import { listConferencesForUser } from '../services/conferenceService'
import { listMembersByRole, type RoleMember } from '../services/userService'
import {
  declareConflict,
  getManuscriptSignedUrl,
  listReviewAssignments,
  submitReview,
} from '../services/reviewService'
import type {
  Conference,
  ReviewAssignment,
  ReviewRecommendation,
  SubmissionStatus,
} from '../types/domain'

const recommendations: ReviewRecommendation[] = [
  'accept',
  'weak_accept',
  'borderline',
  'weak_reject',
  'reject',
]

export const ReviewsPage = () => {
  const { appUser } = useAuth()
  const [assignments, setAssignments] = useState<ReviewAssignment[]>([])
  const [conferences, setConferences] = useState<Conference[]>([])
  const [reviewers, setReviewers] = useState<RoleMember[]>([])
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [manuscriptUrl, setManuscriptUrl] = useState<string | null>(null)
  const [manuscriptError, setManuscriptError] = useState<string | null>(null)
  const [manuscriptLoading, setManuscriptLoading] = useState(false)
  const [recommendation, setRecommendation] = useState<ReviewRecommendation>('borderline')
  const [score, setScore] = useState(5)
  const [comments, setComments] = useState('')
  const [conflictReason, setConflictReason] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [filterConferenceId, setFilterConferenceId] = useState('all')
  const [filterReviewerId, setFilterReviewerId] = useState('all')
  const [filterStatus, setFilterStatus] = useState<'all' | SubmissionStatus>('all')
  const [filterConflict, setFilterConflict] = useState<'all' | 'conflict' | 'clear' | 'recused'>('clear')
  const [filterQuery, setFilterQuery] = useState('')

  const [error, setError] = useState<string | null>(null)

  const loadAssignments = useCallback(async () => {
    if (!appUser) return

    try {
      setError(null)
      const reviewerId = appUser.role === 'reviewer' ? appUser.id : undefined
      const rows = await listReviewAssignments({
        firebaseUid: appUser.firebaseUid,
        reviewerId,
      })
      setAssignments(rows)
      setSelectedAssignmentId((current) => current || rows[0]?.id || '')

      if (appUser.role === 'organizer') {
        const [conferenceRows, reviewerRows] = await Promise.all([
          listConferencesForUser(appUser.firebaseUid, appUser.id),
          listMembersByRole('reviewer'),
        ])

        const organizerOwnedConferences = conferenceRows.filter(
          (conference) => conference.created_by === appUser.id,
        )

        setConferences(organizerOwnedConferences)
        setReviewers(reviewerRows)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load assignments')
    }
  }, [appUser])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAssignments()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadAssignments])

  const onSubmitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!appUser) {
      setError('Please sign in to submit a review.')
      setSuccessMessage(null)
      return
    }

    if (!selectedAssignmentId) {
      setError('Please select a review assignment.')
      setSuccessMessage(null)
      return
    }

    if (!Number.isFinite(score) || score < 0 || score > 10) {
      setError('Please enter a valid rubric score between 0 and 10.')
      setSuccessMessage(null)
      return
    }

    if (selectedAssignment?.is_recused) {
      setError('This assignment is recused and cannot be reviewed.')
      setSuccessMessage(null)
      return
    }

    try {
      setIsSubmittingReview(true)
      setError(null)
      setSuccessMessage(null)
      await submitReview({
        assignmentId: selectedAssignmentId,
        recommendation,
        score,
        comments,
        firebaseUid: appUser.firebaseUid,
      })
      setComments('')
      await loadAssignments()
      setSuccessMessage('Review submitted successfully.')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Review submission failed')
      setSuccessMessage(null)
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const onDeclareConflict = async () => {
    if (!appUser) {
      setError('Please sign in to declare a conflict.')
      return
    }

    if (!selectedAssignmentId) {
      setError('Please select an assignment to recuse.')
      return
    }

    try {
      setError(null)
      setSuccessMessage(null)
      await declareConflict({
        assignmentId: selectedAssignmentId,
        reason: conflictReason,
        recused: true,
        firebaseUid: appUser.firebaseUid,
      })
      setConflictReason('')
      await loadAssignments()
    } catch (conflictError) {
      setError(conflictError instanceof Error ? conflictError.message : 'Conflict declaration failed')
    }
  }

  const selectedAssignment = useMemo(
    () => assignments.find((assignment) => assignment.id === selectedAssignmentId) ?? null,
    [assignments, selectedAssignmentId],
  )

  useEffect(() => {
    if (!selectedAssignment?.manuscript_path) {
      setManuscriptUrl(null)
      setManuscriptError(null)
      setManuscriptLoading(false)
      return
    }

    let cancelled = false

    const loadSignedUrl = async () => {
      try {
        setManuscriptLoading(true)
        setManuscriptError(null)
        const url = await getManuscriptSignedUrl(selectedAssignment.manuscript_path ?? '')
        if (!cancelled) {
          setManuscriptUrl(url)
        }
      } catch (urlError) {
        if (!cancelled) {
          setManuscriptUrl(null)
          setManuscriptError(
            urlError instanceof Error ? urlError.message : 'Failed to load manuscript link',
          )
        }
      } finally {
        if (!cancelled) {
          setManuscriptLoading(false)
        }
      }
    }

    void loadSignedUrl()

    return () => {
      cancelled = true
    }
  }, [selectedAssignment?.id, selectedAssignment?.manuscript_path])

  const reviewerById = useMemo(() => {
    return new Map(reviewers.map((reviewer) => [reviewer.id, reviewer]))
  }, [reviewers])

  const filteredAssignments = useMemo(() => {
    if (appUser?.role !== 'organizer') {
      return assignments
    }

    const normalizedQuery = filterQuery.trim().toLowerCase()

    return assignments.filter((assignment) => {
      const reviewer = reviewerById.get(assignment.reviewer_id)

      const matchesConference =
        filterConferenceId === 'all' || assignment.conference_id === filterConferenceId

      const matchesReviewer =
        filterReviewerId === 'all' || assignment.reviewer_id === filterReviewerId

      const matchesStatus =
        filterStatus === 'all' || assignment.submission_status === filterStatus

      const matchesConflict =
        filterConflict === 'all' ||
        (filterConflict === 'conflict' && assignment.conflict_declared) ||
        (filterConflict === 'clear' && !assignment.conflict_declared && !assignment.is_recused) ||
        (filterConflict === 'recused' && assignment.is_recused)

      const searchable = [
        assignment.id,
        assignment.submission_id,
        assignment.reviewer_id,
        assignment.submission_title ?? '',
        assignment.submission_abstract ?? '',
        assignment.conference_title ?? '',
        reviewer?.fullName ?? '',
      ]
        .join(' ')
        .toLowerCase()

      const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery)

      return (
        matchesConference &&
        matchesReviewer &&
        matchesStatus &&
        matchesConflict &&
        matchesQuery
      )
    })
  }, [
    appUser?.role,
    assignments,
    filterConferenceId,
    filterConflict,
    filterQuery,
    filterReviewerId,
    filterStatus,
    reviewerById,
  ])

  const filteredReviewerAssignments = useMemo(() => {
    if (appUser?.role !== 'reviewer') {
      return assignments
    }

    const normalizedQuery = filterQuery.trim().toLowerCase()

    return assignments.filter((assignment) => {
      const matchesConflict =
        filterConflict === 'all' ||
        (filterConflict === 'conflict' && assignment.conflict_declared) ||
        (filterConflict === 'clear' && !assignment.conflict_declared && !assignment.is_recused) ||
        (filterConflict === 'recused' && assignment.is_recused)

      const searchable = [
        assignment.id,
        assignment.submission_id,
        assignment.submission_title ?? '',
        assignment.submission_abstract ?? '',
      ]
        .join(' ')
        .toLowerCase()
      const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery)

      return matchesConflict && matchesQuery
    })
  }, [appUser?.role, assignments, filterConflict, filterQuery])

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Review Oversight"
        subtitle="Track assignments and conflicts to keep peer review progressing on schedule."
      >
        {error ? <p className="author-error">{error}</p> : null}
        {successMessage ? <p style={{ color: '#166534' }}>{successMessage}</p> : null}

        <section className="submission-grid">
          <article className="submission-main-card">
            <div className="submission-card-head">
              <h3>Assignment Monitor</h3>
              <span>Organizer</span>
            </div>

            <div className="two-col-fields">
              <label>
                Conference
                <select
                  value={filterConferenceId}
                  onChange={(event) => setFilterConferenceId(event.target.value)}
                >
                  <option value="all">All conferences</option>
                  {conferences.map((conference) => (
                    <option key={conference.id} value={conference.id}>
                      {conference.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Reviewer
                <select
                  value={filterReviewerId}
                  onChange={(event) => setFilterReviewerId(event.target.value)}
                >
                  <option value="all">All reviewers</option>
                  {reviewers.map((reviewer) => (
                    <option key={reviewer.id} value={reviewer.id}>
                      {reviewer.fullName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="two-col-fields">
              <label>
                Submission Status
                <select
                  value={filterStatus}
                  onChange={(event) =>
                    setFilterStatus(event.target.value as 'all' | SubmissionStatus)
                  }
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under review</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <label>
                Conflict State
                <select
                  value={filterConflict}
                  onChange={(event) =>
                    setFilterConflict(
                      event.target.value as 'all' | 'conflict' | 'clear' | 'recused',
                    )
                  }
                >
                  <option value="all">All</option>
                  <option value="clear">Clear</option>
                  <option value="conflict">Conflict declared</option>
                  <option value="recused">Recused</option>
                </select>
              </label>
            </div>

            <label>
              Search
              <input
                value={filterQuery}
                onChange={(event) => setFilterQuery(event.target.value)}
                placeholder="Search by assignment, submission, reviewer"
              />
            </label>

            <label>
              Select Assignment
              <select
                value={selectedAssignmentId}
                onChange={(event) => setSelectedAssignmentId(event.target.value)}
              >
                {filteredAssignments.map((assignment) => (
                  <option key={assignment.id} value={assignment.id}>
                    {assignment.submission_title ?? assignment.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Add Conflict Note
              <textarea
                rows={4}
                value={conflictReason}
                onChange={(event) => setConflictReason(event.target.value)}
                placeholder="Record conflict notes for selected assignment"
              />
            </label>

            <div className="submission-actions">
              <button className="btn btn-secondary" onClick={() => void onDeclareConflict()}>
                Mark Conflict / Recuse
              </button>
            </div>
          </article>

          <aside className="submission-side-col">
            <article className="tip-card">
              <h4>Assignment Details</h4>
              {selectedAssignment ? (
                <>
                  <p>
                    <strong>{selectedAssignment.submission_title ?? 'Untitled submission'}</strong>
                  </p>
                  <p>{selectedAssignment.submission_abstract ?? 'No abstract provided.'}</p>
                  <p>
                    Conference: {selectedAssignment.conference_title ?? selectedAssignment.conference_id}
                  </p>
                  <p>Status: {selectedAssignment.submission_status ?? 'unknown'}</p>
                  <p>
                    Review: {selectedAssignment.review_submitted_at ? 'submitted' : 'pending'}
                  </p>
                  {selectedAssignment.review_submitted_at ? (
                    <p>
                      Recommendation: {selectedAssignment.review_recommendation ?? 'n/a'}
                      {selectedAssignment.review_score != null
                        ? ` (${selectedAssignment.review_score}/10)`
                        : ''}
                    </p>
                  ) : null}
                  {manuscriptLoading ? <p>Preparing manuscript link...</p> : null}
                  {manuscriptError ? <p className="author-error">{manuscriptError}</p> : null}
                  {manuscriptUrl ? (
                    <a className="full-history-btn" href={manuscriptUrl} target="_blank" rel="noreferrer">
                      Open Manuscript File
                    </a>
                  ) : null}
                </>
              ) : (
                <p>Select an assignment to preview full submission details.</p>
              )}
            </article>
          </aside>
        </section>

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Review Assignment Feed ({filteredAssignments.length})</h3>
          </div>
          <div className="manuscript-list">
            {filteredAssignments.map((assignment) => {
              const reviewer = reviewerById.get(assignment.reviewer_id)

              return (
              <article
                key={assignment.id}
                className="manuscript-card"
                onClick={() => setSelectedAssignmentId(assignment.id)}
                style={{
                  cursor: 'pointer',
                  borderColor: selectedAssignmentId === assignment.id ? 'var(--accent)' : undefined,
                }}
              >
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
                  <p>
                    Submission: {assignment.submission_id.slice(0, 8)} • Reviewer:{' '}
                    {reviewer?.fullName ?? assignment.reviewer_id.slice(0, 8)}
                  </p>
                  <p>
                    Review: {assignment.review_submitted_at ? 'submitted' : 'pending'}
                    {assignment.review_recommendation
                      ? ` • ${assignment.review_recommendation}`
                      : ''}
                  </p>
                </div>
              </article>
              )
            })}

            {filteredAssignments.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No review assignments found</h4>
                  <p>Assign reviewers from the submissions board first.</p>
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
        title="Review Desk"
        subtitle="Submit rubric evaluations and declare conflicts for assigned manuscripts."
      >
        <section className="submission-grid">
          <form className="submission-main-card" onSubmit={onSubmitReview}>
            <div className="submission-card-head">
              <h3>Submit Review</h3>
              <span>Reviewer</span>
            </div>

            <div className="two-col-fields">
              <label>
                Queue State
                <select
                  value={filterConflict}
                  onChange={(event) =>
                    setFilterConflict(
                      event.target.value as 'all' | 'conflict' | 'clear' | 'recused',
                    )
                  }
                >
                  <option value="all">All</option>
                  <option value="clear">Active only</option>
                  <option value="conflict">Conflict declared</option>
                  <option value="recused">Recused</option>
                </select>
              </label>

              <label>
                Search
                <input
                  value={filterQuery}
                  onChange={(event) => setFilterQuery(event.target.value)}
                  placeholder="Search assignment or submission"
                />
              </label>
            </div>

            <label>
              Assignment
              <select
                value={selectedAssignmentId}
                onChange={(event) => setSelectedAssignmentId(event.target.value)}
              >
                {filteredReviewerAssignments.map((assignment) => (
                  <option key={assignment.id} value={assignment.id}>
                    {assignment.submission_title ?? assignment.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Recommendation
              <select
                value={recommendation}
                onChange={(event) =>
                  setRecommendation(event.target.value as ReviewRecommendation)
                }
              >
                {recommendations.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Rubric Score (0-10)
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={score}
                onChange={(event) => setScore(Number(event.target.value))}
              />
            </label>

            <label>
              Reviewer Comments
              <textarea
                rows={5}
                value={comments}
                onChange={(event) => setComments(event.target.value)}
                placeholder="Structured feedback for the author"
              />
            </label>

            {selectedAssignment?.is_recused ? (
              <p className="author-error">
                This assignment is recused — you cannot submit a review for it. Switch the Queue
                State filter to <strong>Active only</strong> to see reviewable assignments.
              </p>
            ) : null}
            {error ? <p className="author-error">{error}</p> : null}
            {successMessage ? (
              <p style={{ color: '#166534', fontWeight: 600 }}>{successMessage}</p>
            ) : null}
            <div className="submission-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={selectedAssignment?.is_recused || isSubmittingReview}
              >
                {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>

          <aside className="submission-side-col">
            <article className="tip-card">
              <h4>Selected Assignment Details</h4>
              {selectedAssignment ? (
                <>
                  <p>
                    <strong>{selectedAssignment.submission_title ?? 'Untitled submission'}</strong>
                  </p>
                  <p>{selectedAssignment.submission_abstract ?? 'No abstract provided.'}</p>
                  <p>Status: {selectedAssignment.submission_status ?? 'unknown'}</p>
                  <p>
                    Review Status: {selectedAssignment.review_submitted_at ? 'submitted' : 'pending'}
                  </p>
                  {selectedAssignment.review_submitted_at ? (
                    <p>
                      Last recommendation: {selectedAssignment.review_recommendation ?? 'n/a'}
                      {selectedAssignment.review_score != null
                        ? ` (${selectedAssignment.review_score}/10)`
                        : ''}
                    </p>
                  ) : null}
                  {manuscriptLoading ? <p>Preparing manuscript link...</p> : null}
                  {manuscriptError ? <p className="author-error">{manuscriptError}</p> : null}
                  {manuscriptUrl ? (
                    <a className="full-history-btn" href={manuscriptUrl} target="_blank" rel="noreferrer">
                      Open Manuscript File
                    </a>
                  ) : null}
                </>
              ) : (
                <p>Select an assignment to preview submission details and file.</p>
              )}
              <p>
                If a conflict exists, declare and recuse from this assignment before submitting
                a review.
              </p>
              <textarea
                rows={4}
                value={conflictReason}
                onChange={(event) => setConflictReason(event.target.value)}
                placeholder="Explain conflict of interest"
              />
              <div className="submission-actions" style={{ marginTop: '0.6rem' }}>
                <button className="btn btn-secondary" onClick={() => void onDeclareConflict()}>
                  Declare Conflict and Recuse
                </button>
              </div>
            </article>
          </aside>
        </section>

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Assigned Queue ({filteredReviewerAssignments.length})</h3>
          </div>
          <div className="manuscript-list">
            {filteredReviewerAssignments.map((assignment) => (
              <article
                key={assignment.id}
                className="manuscript-card"
                onClick={() => setSelectedAssignmentId(assignment.id)}
                style={{
                  cursor: 'pointer',
                  borderColor: selectedAssignmentId === assignment.id ? 'var(--accent)' : undefined,
                }}
              >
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

            {filteredReviewerAssignments.length === 0 ? (
              <article className="manuscript-card">
                <div>
                  <span className="status-chip status-draft">empty</span>
                  <h4>No assignments match these filters</h4>
                  <p>Change filters or wait for new assignments.</p>
                </div>
              </article>
            ) : null}
          </div>
        </section>
      </ReviewerWorkspace>
    )
  }

  return (
    <section className="grid-2">
      <article className="panel">
        <h2>Reviewer: Assignment and Scoring</h2>
        {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}
        <form onSubmit={onSubmitReview} style={{ display: 'grid', gap: '0.7rem' }}>
          <label>
            Assignment
            <select
              value={selectedAssignmentId}
              onChange={(event) => setSelectedAssignmentId(event.target.value)}
            >
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            Recommendation
            <select
              value={recommendation}
              onChange={(event) =>
                setRecommendation(event.target.value as ReviewRecommendation)
              }
            >
              {recommendations.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            Rubric Score (0-10)
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={score}
              onChange={(event) => setScore(Number(event.target.value))}
            />
          </label>
          <textarea
            rows={4}
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            placeholder="Structured feedback for the author"
          />
          <button type="submit" className="btn btn-primary">
            Submit Review
          </button>
        </form>
      </article>

      <article className="panel">
        <h2>Conflict of Interest</h2>
        <p className="muted">
          Use this to recuse yourself from an assignment with a mandatory reason.
        </p>
        <textarea
          rows={4}
          value={conflictReason}
          onChange={(event) => setConflictReason(event.target.value)}
          placeholder="Explain conflict of interest"
        />
        <div style={{ marginTop: '0.7rem' }}>
          <button className="btn btn-secondary" onClick={() => void onDeclareConflict()}>
            Declare Conflict and Recuse
          </button>
        </div>
        <div style={{ marginTop: '1rem', display: 'grid', gap: '0.6rem' }}>
          {assignments.map((assignment) => (
            <div key={assignment.id} style={{ borderTop: '1px solid var(--line)', paddingTop: '0.6rem' }}>
              <div>
                <strong>{assignment.id}</strong>
              </div>
              <div className="muted">
                {assignment.conflict_declared ? 'Conflict declared' : 'No conflict'}
                {assignment.is_recused ? ' • Recused' : ''}
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}
