import type { AppRole } from '../types/auth'

export interface NavItem {
  to: string
  label: string
  roles: AppRole[]
}

export const navItems: NavItem[] = [
  { to: '/app/dashboard', label: 'Dashboard', roles: ['admin', 'organizer', 'author', 'reviewer', 'speaker', 'attendee'] },
  { to: '/app/conferences', label: 'Conferences', roles: ['admin', 'organizer'] },
  { to: '/app/submissions', label: 'Submissions', roles: ['admin', 'organizer', 'author'] },
  { to: '/app/reviews', label: 'Reviews', roles: ['admin', 'organizer', 'reviewer'] },
  { to: '/app/decisions', label: 'Decisions', roles: ['admin', 'organizer'] },
  { to: '/app/reports', label: 'Reports', roles: ['admin', 'organizer'] },
  { to: '/app/participant-feedback', label: 'Participant Feedback', roles: ['admin', 'organizer'] },
  { to: '/app/registrations', label: 'Registrations', roles: ['speaker', 'attendee'] },
  { to: '/app/admin', label: 'Admin', roles: ['admin'] },
]

export const canAccess = (role: AppRole, allowed: AppRole[]) => allowed.includes(role)
