import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { RoleSwitchButton } from '../auth/RoleSwitchButton'

interface ParticipantWorkspaceProps {
  title: string
  subtitle: string
  children: ReactNode
}

export const ParticipantWorkspace = ({
  title,
  subtitle,
  children,
}: ParticipantWorkspaceProps) => {
  const { appUser, signOutUser } = useAuth()

  return (
    <div className="organizer-layout">
      <aside className="organizer-sidebar">
        <div className="organizer-brand">
          <div className="logo-dot">KC</div>
          <div>
            <h1>KConference</h1>
            <p>Participant Portal</p>
          </div>
        </div>

        <nav className="author-side-nav">
          <NavLink to="/app/dashboard" end>
            Dashboard
          </NavLink>
          <NavLink to="/app/registrations">My Registrations</NavLink>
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
            <NavLink to="/app/registrations">Registrations</NavLink>
          </nav>
          <div className="topbar-user-group">
            <div className="author-user-pill">{appUser?.fullName ?? 'Participant'}</div>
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
