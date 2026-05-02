import type { Submission } from '../../types/domain'

interface Props {
  submission: Submission
}

/**
 * Shows a meaningful label for a submission card.
 * Augments the DB status with review-coverage information so authors,
 * reviewers and organisers all see a consistent, informative indicator.
 */
export const SubmissionStatusBadge = ({ submission }: Props) => {
  const { status, review_count, submitted_review_count, has_decision } = submission

  // Decision published — show final status
  if (has_decision || status === 'accepted' || status === 'rejected') {
    return (
      <span className={`status-chip status-${status}`}>
        {status}
      </span>
    )
  }

  // All active reviewers submitted, but organiser has not published decision yet
  if (
    status === 'under_review' &&
    review_count !== undefined &&
    review_count > 0 &&
    submitted_review_count !== undefined &&
    submitted_review_count >= review_count
  ) {
    return (
      <span className="status-chip status-review_complete">review complete</span>
    )
  }

  // Reviewer(s) have submitted reviews but decision not yet published
  if (
    status === 'under_review' &&
    submitted_review_count !== undefined &&
    submitted_review_count > 0
  ) {
    const total = review_count ?? submitted_review_count
    return (
      <>
        <span className="status-chip status-under_review">under review</span>
        <span className="status-chip" style={{ background: '#d1fae5', color: '#065f46', marginLeft: '0.35rem' }}>
          {submitted_review_count}/{total} reviewed
        </span>
      </>
    )
  }

  // Assigned to reviewer but no review yet
  if (status === 'under_review') {
    return (
      <span className="status-chip status-under_review">under review</span>
    )
  }

  return (
    <span className={`status-chip status-${status}`}>
      {status.replace('_', ' ')}
    </span>
  )
}
