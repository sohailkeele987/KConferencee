import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { RoleSwitchButton } from '../auth/RoleSwitchButton'
import { useAuth } from '../../hooks/useAuth'

interface OrganizerWorkspaceProps {
  title: string
  subtitle: string
  children: ReactNode
}

export const OrganizerWorkspace = ({
  title,
  subtitle,
  children,
}: OrganizerWorkspaceProps) => {
  const { appUser, signOutUser } = useAuth()

  return (
    <div className="organizer-layout">
      <aside className="organizer-sidebar">
        <div className="organizer-brand">
          <div className="logo-dot">KC</div>
          <div>
            <h1>KConference</h1>
            <p>Organizer Console</p>
          </div>
        </div>

        <Link className="author-new-btn" to="/app/dashboard">
          Organizer Home
        </Link>

        <nav className="author-side-nav">
          <NavLink to="/app/dashboard" end>
            Dashboard
          </NavLink>
          <NavLink to="/app/conferences">Conferences</NavLink>
          <NavLink to="/app/submissions">Submissions</NavLink>
          <NavLink to="/app/decisions">Decisions</NavLink>
          <NavLink to="/app/reports">Reports</NavLink>
          <NavLink to="/app/participant-feedback">Participant Feedback</NavLink>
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
            <NavLink to="/app/conferences">Conference Hub</NavLink>
            <NavLink to="/app/submissions">Manuscripts</NavLink>
            <NavLink to="/app/decisions">Decisions</NavLink>
            <NavLink to="/app/reports">Reports</NavLink>
            <NavLink to="/app/participant-feedback">Participant Feedback</NavLink>
          </nav>
          <div className="topbar-user-group">
            <div className="author-user-pill">{appUser?.fullName ?? 'Organizer'}</div>
            <RoleSwitchButton />
          </div>
        </header>

        <div className="author-content">
          <section className="submission-page-header">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </section>
          {children}
        </div>
      </section>
    </div>
  )
}
