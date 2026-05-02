import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { RoleSwitchButton } from '../auth/RoleSwitchButton'

interface ReviewerWorkspaceProps {
  title: string
  subtitle: string
  children: ReactNode
}

export const ReviewerWorkspace = ({
  title,
  subtitle,
  children,
}: ReviewerWorkspaceProps) => {
  const { appUser, signOutUser } = useAuth()

  return (
    <div className="organizer-layout">
      <aside className="organizer-sidebar">
        <div className="organizer-brand">
          <div className="logo-dot">KC</div>
          <div>
            <h1>KConference</h1>
            <p>Reviewer Console</p>
          </div>
        </div>

        <nav className="author-side-nav">
          <NavLink to="/app/dashboard" end>
            Dashboard
          </NavLink>
          <NavLink to="/app/reviews">Reviews</NavLink>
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
            <NavLink to="/app/reviews">Review Desk</NavLink>
          </nav>
          <div className="topbar-user-group">
            <div className="author-user-pill">{appUser?.fullName ?? 'Reviewer'}</div>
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
