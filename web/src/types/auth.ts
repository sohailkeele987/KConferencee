export type AppRole =
  | 'admin'
  | 'organizer'
  | 'author'
  | 'reviewer'
  | 'speaker'
  | 'attendee'

export interface AppUser {
  id: string
  firebaseUid: string
  email: string
  fullName: string
  role: AppRole
  avatarUrl?: string
}
