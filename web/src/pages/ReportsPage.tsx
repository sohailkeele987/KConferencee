import { useEffect, useState } from 'react'
import { OrganizerWorkspace } from '../components/layout/OrganizerWorkspace'
import {
  getDashboardReport,
  type DashboardReport,
} from '../services/reportingService'
import { useAuth } from '../hooks/useAuth'

export const ReportsPage = () => {
  const { appUser } = useAuth()
  const [report, setReport] = useState<DashboardReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadReport = async () => {
      try {
        setError(null)
        const data = await getDashboardReport()
        setReport(data)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load report')
      }
    }

    void loadReport()
  }, [])

  if (appUser?.role === 'organizer') {
    return (
      <OrganizerWorkspace
        title="Reporting"
        subtitle="Live metrics for conference progress, review load, and decision outcomes."
      >
        {error ? <p className="author-error">{error}</p> : null}
        {report ? (
          <section className="author-stats-grid organizer-metrics-grid">
            <article className="stat-card stat-card-main">
              <p>Total Conferences</p>
              <h2>{String(report.conferences).padStart(2, '0')}</h2>
            </article>
            <article className="stat-card">
              <p>Total Submissions</p>
              <h3>{String(report.submissions).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Author Submissions</p>
              <h3>{String(report.submittedByAuthors).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Accepted</p>
              <h3>{String(report.accepted).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Rejected</p>
              <h3>{String(report.rejected).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Reviews Submitted</p>
              <h3>{String(report.reviewsSubmitted).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Under Review (In Progress)</p>
              <h3>{String(report.underReviewInProgress).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Review Complete</p>
              <h3>{String(report.reviewComplete).padStart(2, '0')}</h3>
            </article>
            <article className="stat-card">
              <p>Decisions Published</p>
              <h3>{String(report.decisionsPublished).padStart(2, '0')}</h3>
            </article>
          </section>
        ) : (
          <p className="muted">Loading report...</p>
        )}
      </OrganizerWorkspace>
    )
  }

  return (
    <section className="panel">
      <h2>Organizer Reporting</h2>
      <p className="muted">
        Registration and submission trends for presentation evidence and sprint reporting.
      </p>
      {error ? <p style={{ color: '#b91c1c' }}>{error}</p> : null}
      {report ? (
        <div className="grid-2" style={{ marginTop: '0.8rem' }}>
          <article className="panel">
            <h3>Total Conferences</h3>
            <strong>{report.conferences}</strong>
          </article>
          <article className="panel">
            <h3>Total Submissions</h3>
            <strong>{report.submissions}</strong>
          </article>
          <article className="panel">
            <h3>Author Submissions</h3>
            <strong>{report.submittedByAuthors}</strong>
          </article>
          <article className="panel">
            <h3>Accepted</h3>
            <strong>{report.accepted}</strong>
          </article>
          <article className="panel">
            <h3>Rejected</h3>
            <strong>{report.rejected}</strong>
          </article>
          <article className="panel">
            <h3>Reviews Submitted</h3>
            <strong>{report.reviewsSubmitted}</strong>
          </article>
          <article className="panel">
            <h3>Under Review (In Progress)</h3>
            <strong>{report.underReviewInProgress}</strong>
          </article>
          <article className="panel">
            <h3>Review Complete</h3>
            <strong>{report.reviewComplete}</strong>
          </article>
          <article className="panel">
            <h3>Decisions Published</h3>
            <strong>{report.decisionsPublished}</strong>
          </article>
        </div>
      ) : (
        <p className="muted">Loading report...</p>
      )}
    </section>
  )
}
