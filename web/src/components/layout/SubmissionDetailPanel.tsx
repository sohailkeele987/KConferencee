import { useEffect, useState } from 'react'
import { getSubmissionDetail } from '../../services/submissionService'
import { getManuscriptSignedUrl } from '../../services/reviewService'
import type { SubmissionDetail } from '../../types/domain'

interface Props {
  submissionId: string
  firebaseUid: string
  onClose: () => void
}

const recommendationLabel: Record<string, string> = {
  accept: 'Accept',
  weak_accept: 'Weak Accept',
  borderline: 'Borderline',
  weak_reject: 'Weak Reject',
  reject: 'Reject',
}

export const SubmissionDetailPanel = ({ submissionId, firebaseUid, onClose }: Props) => {
  const [detail, setDetail] = useState<SubmissionDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [manuscriptUrl, setManuscriptUrl] = useState<string | null>(null)
  const [manuscriptError, setManuscriptError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const data = await getSubmissionDetail({ firebaseUid, submissionId })
        if (!cancelled) setDetail(data as SubmissionDetail)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load details.')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => { cancelled = true }
  }, [firebaseUid, submissionId])

  useEffect(() => {
    if (!detail?.manuscript_path) {
      setManuscriptUrl(null)
      return
    }

    let cancelled = false

    const loadUrl = async () => {
      try {
        setManuscriptError(null)
        const url = await getManuscriptSignedUrl(detail.manuscript_path ?? '')
        if (!cancelled) setManuscriptUrl(url)
      } catch (err) {
        if (!cancelled) setManuscriptError(err instanceof Error ? err.message : 'Cannot load manuscript link.')
      }
    }

    void loadUrl()
    return () => { cancelled = true }
  }, [detail?.manuscript_path])

  return (
    <div className="submission-detail-overlay" onClick={onClose}>
      <div
        className="submission-detail-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="submission-detail-header">
          <h2>Submission Details</h2>
          <button className="submission-detail-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {isLoading ? <p className="muted">Loading submission details...</p> : null}
        {error ? <p className="author-error">{error}</p> : null}

        {!isLoading && detail ? (
          <>
            {/* Conference Section */}
            <section className="submission-detail-section">
              <h3 className="submission-detail-section-title">Conference</h3>
              <div className="submission-detail-grid">
                <div>
                  <span className="detail-label">Title</span>
                  <span className="detail-value">{detail.conference.title}</span>
                </div>
                <div>
                  <span className="detail-label">Status</span>
                  <span className={`status-chip status-${detail.conference.status}`}>
                    {detail.conference.status}
                  </span>
                </div>
                <div>
                  <span className="detail-label">Start</span>
                  <span className="detail-value">
                    {new Date(detail.conference.start_at).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="detail-label">End</span>
                  <span className="detail-value">
                    {new Date(detail.conference.end_at).toLocaleString()}
                  </span>
                </div>
                {detail.conference.description ? (
                  <div className="detail-full-row">
                    <span className="detail-label">Description</span>
                    <span className="detail-value">{detail.conference.description}</span>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Submission Section */}
            <section className="submission-detail-section">
              <h3 className="submission-detail-section-title">Submission</h3>
              <div className="submission-detail-grid">
                <div>
                  <span className="detail-label">Title</span>
                  <span className="detail-value">{detail.submission.title}</span>
                </div>
                <div>
                  <span className="detail-label">Status</span>
                  <span className={`status-chip status-${detail.submission.status}`}>
                    {detail.submission.status.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <span className="detail-label">Submitted</span>
                  <span className="detail-value">
                    {detail.submission.submitted_at
                      ? new Date(detail.submission.submitted_at).toLocaleString()
                      : 'Not yet submitted'}
                  </span>
                </div>
                <div className="detail-full-row">
                  <span className="detail-label">Abstract</span>
                  <span className="detail-value">{detail.submission.abstract}</span>
                </div>
              </div>

              <div style={{ marginTop: '0.75rem' }}>
                {manuscriptError ? <p className="author-error">{manuscriptError}</p> : null}
                {manuscriptUrl ? (
                  <a
                    className="btn btn-secondary"
                    href={manuscriptUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open Manuscript File
                  </a>
                ) : !manuscriptError && detail.manuscript_path ? (
                  <p className="muted">Preparing manuscript link...</p>
                ) : !detail.manuscript_path ? (
                  <p className="muted">No manuscript file uploaded yet.</p>
                ) : null}
              </div>
            </section>

            {/* Decision Section */}
            {detail.decision ? (
              <section className="submission-detail-section">
                <h3 className="submission-detail-section-title">Decision</h3>
                <div className="submission-detail-grid">
                  <div>
                    <span className="detail-label">Outcome</span>
                    <span className={`status-chip status-${detail.decision.decision}`}>
                      {detail.decision.decision}
                    </span>
                  </div>
                  <div>
                    <span className="detail-label">Date</span>
                    <span className="detail-value">
                      {new Date(detail.decision.created_at).toLocaleString()}
                    </span>
                  </div>
                  {detail.decision.decision_reason ? (
                    <div className="detail-full-row">
                      <span className="detail-label">Reason</span>
                      <span className="detail-value">{detail.decision.decision_reason}</span>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* Reviews Section */}
            <section className="submission-detail-section">
              <h3 className="submission-detail-section-title">
                Reviewer Feedback ({detail.reviews.length})
              </h3>

              {detail.reviews.length === 0 ? (
                <p className="muted">
                  No reviews submitted yet. Reviews will appear here once reviewers complete
                  their evaluations.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  {detail.reviews.map((review, index) => (
                    <article key={review.id} className="submission-detail-review-card">
                      <div className="submission-detail-review-head">
                        <span className="detail-label">Review #{index + 1}</span>
                        <span className="muted" style={{ fontSize: '0.75rem' }}>
                          {new Date(review.submitted_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="submission-detail-grid">
                        <div>
                          <span className="detail-label">Recommendation</span>
                          <span className="detail-value">
                            {recommendationLabel[review.recommendation] ?? review.recommendation}
                          </span>
                        </div>
                        {review.score != null ? (
                          <div>
                            <span className="detail-label">Score</span>
                            <span className="detail-value">{review.score} / 10</span>
                          </div>
                        ) : null}
                        {review.comments ? (
                          <div className="detail-full-row">
                            <span className="detail-label">Comments</span>
                            <span className="detail-value">{review.comments}</span>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  )
}
