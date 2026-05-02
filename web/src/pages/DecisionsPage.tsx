import { useCallback, useEffect, useState } from 'react'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import { useAuth } from '../hooks/useAuth'
import { listSubmissionsForUser, publishDecision } from '../services/submissionService'
import type { Submission } from '../types/domain'

export const DecisionsPage = () => {
  const { appUser } = useAuth()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [submissionId, setSubmissionId] = useState('')
  const [decision, setDecision] = useState<'accepted' | 'rejected'>('accepted')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const loadSubmissions = useCallback(async () => {
    try {
      setError(null)
      if (!appUser) {
        setSubmissions([])
        return
      }

      const rows = await listSubmissionsForUser({ firebaseUid: appUser.firebaseUid })
      setSubmissions(rows)
      if (!submissionId && rows.length > 0) {
        setSubmissionId(rows[0].id)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load submissions')
    }
  }, [appUser, submissionId])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSubmissions()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadSubmissions])

  const handlePublish = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!appUser) {
      setError('Please sign in to publish decisions.')
      return
    }

    if (!submissionId) {
      setError('Please select a submission.')
      return
    }

    if (!reason.trim()) {
      setError('Decision reason is required for audit logs.')
      return
    }

    try {
      setError(null)
      await publishDecision({
        submissionId,
        decidedBy: appUser.id,
        decision,
        reason,
        firebaseUid: appUser.firebaseUid,
      })
      setReason('')
      await loadSubmissions()
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Decision publish failed')
    }
  }

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Decision Center"
        subtitle="Publish accept/reject outcomes with required rationale for the audit trail."
      >
        {error ? <p className="author-error">{error}</p> : null}
        <section className="submission-grid">
          <form className="submission-main-card" onSubmit={handlePublish}>
            <div className="submission-card-head">
              <h3>Publish Decision</h3>
              <span>Organizer</span>
            </div>

            <label>
              Submission
              <select value={submissionId} onChange={(event) => setSubmissionId(event.target.value)}>
                {submissions.map((submission) => (
                  <option key={submission.id} value={submission.id}>
                    {submission.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Decision
              <select
                value={decision}
                onChange={(event) => setDecision(event.target.value as 'accepted' | 'rejected')}
              >
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>

            <label>
              Reason
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={5}
                placeholder="Decision reason (required for audit trail)"
              />
            </label>

            <div className="submission-actions">
              <button className="btn btn-primary" type="submit">
                Publish Decision
              </button>
            </div>
          </form>

          <aside className="submission-side-col">
            <article className="tip-card">
              <h4>Policy Reminder</h4>
              <p>
                Always include a specific reason that maps to review evidence. Decisions are
                visible in audit logs.
              </p>
            </article>
          </aside>
        </section>

        <section className="recent-submissions">
          <div className="row-head">
            <h3>Submission Outcomes</h3>
          </div>
          <div className="manuscript-list">
            {submissions.map((submission) => (
              <article key={submission.id} className="manuscript-card">
                <div>
                  <span className={`status-chip status-${submission.status}`}>
                    {submission.status.replace('_', ' ')}
                  </span>
                  <h4>{submission.title}</h4>
                </div>
              </article>
            ))}
          </div>
        </section>
      </OrganizerWorkspace>
    )
  }

  return (
    <section className="grid-2">
      <article className="panel">
        <h2>Organizer: Publish Decisions</h2>
        <form onSubmit={handlePublish} style={{ display: 'grid', gap: '0.7rem' }}>
          <label>
            Submission
            <select value={submissionId} onChange={(event) => setSubmissionId(event.target.value)}>
              {submissions.map((submission) => (
                <option key={submission.id} value={submission.id}>
                  {submission.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Decision
            <select
              value={decision}
              onChange={(event) => setDecision(event.target.value as 'accepted' | 'rejected')}
            >
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={4}
            placeholder="Decision reason (required for audit trail)"
          />
          <button className="btn btn-primary" type="submit">
            Publish Decision
          </button>
        </form>
        {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}
      </article>

      <article className="panel">
        <h2>Submission Outcomes</h2>
        <div style={{ display: 'grid', gap: '0.7rem' }}>
          {submissions.map((submission) => (
            <div
              key={submission.id}
              style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '0.8rem' }}
            >
              <strong>{submission.title}</strong>
              <div className="muted">Status: {submission.status}</div>
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}
