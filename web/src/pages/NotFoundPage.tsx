import { Link } from 'react-router-dom'

export const NotFoundPage = () => {
  return (
    <div className="page-wrap">
      <section className="panel">
        <h2>Page not found</h2>
        <p className="muted">The route does not exist in this build.</p>
        <Link to="/" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          Back to home
        </Link>
      </section>
    </div>
  )
}
