import { Link } from 'react-router-dom'

export const HomePage = () => {
  return (
    <div className="page-wrap">
      <section className="panel" style={{ padding: '2rem' }}>
        <span className="badge">Agile Web Engineering 2025-2026</span>
        <h1 className="hero-title" style={{ marginTop: '1rem' }}>
          KConference Platform
        </h1>
        <p className="muted" style={{ maxWidth: '72ch' }}>
          Conference setup, paper submission, peer review, scheduling,
          participant registration, announcements, and reporting in one secure
          platform.
        </p>
        <div style={{ marginTop: '1.2rem', display: 'flex', gap: '0.7rem' }}>
          <Link className="btn btn-primary" to="/auth">
            Continue with Google
          </Link>
          <Link className="btn btn-secondary" to="/app/dashboard">
            Open Workspace
          </Link>
        </div>
      </section>
    </div>
  )
}
