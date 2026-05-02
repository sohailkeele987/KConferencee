import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { canAccess, navItems } from '../../config/rbac'

export const AppShell = () => {
  const { appUser, signOutUser } = useAuth()
  const location = useLocation()
  const links = appUser ? navItems.filter((item) => canAccess(appUser.role, item.roles)) : []

  const isAuthorImmersiveRoute =
    appUser?.role === 'author' &&
    (location.pathname === '/app/dashboard' || location.pathname === '/app/submissions')

  const isOrganizerImmersiveRoute =
    appUser?.role === 'organizer' &&
    [
      '/app/dashboard',
      '/app/conferences',
      '/app/submissions',
      '/app/reviews',
      '/app/decisions',
      '/app/reports',
      '/app/participant-feedback',
    ].includes(location.pathname)

  const isReviewerImmersiveRoute =
    appUser?.role === 'reviewer' &&
    ['/app/dashboard', '/app/reviews'].includes(location.pathname)

  const isParticipantImmersiveRoute =
    (appUser?.role === 'attendee' || appUser?.role === 'speaker') &&
    ['/app/dashboard', '/app/registrations'].includes(location.pathname)

  if (
    isAuthorImmersiveRoute ||
    isOrganizerImmersiveRoute ||
    isReviewerImmersiveRoute ||
    isParticipantImmersiveRoute
  ) {
    return (
      <main>
        <Outlet />
      </main>
    )
  }

  return (
    <div className="page-wrap">
      <header className="panel" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <strong>KConference Workspace</strong>
            <div className="muted">Role: {appUser?.role}</div>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `btn ${isActive ? 'btn-primary' : 'btn-secondary'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <button className="btn btn-secondary" onClick={signOutUser}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
