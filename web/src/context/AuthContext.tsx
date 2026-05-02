import {
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth'
import {
  useCallback,
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { auth, googleProvider } from '../lib/firebase'
import {
  getPrimaryRole,
  getUserRoles,
  assignSelectedRole,
  mapProfileToAppUser,
  syncUserProfile,
} from '../services/userService'
import type { AppRole, AppUser } from '../types/auth'

const PENDING_ROLE_KEY = 'kconference_pending_role'
const ACTIVE_ROLE_KEY_PREFIX = 'kconference_active_role'

const getActiveRoleStorageKey = (firebaseUid: string) =>
  `${ACTIVE_ROLE_KEY_PREFIX}_${firebaseUid}`

interface AuthContextValue {
  appUser: AppUser | null
  firebaseUser: User | null
  availableRoles: AppRole[]
  isLoading: boolean
  authSyncError: string | null
  signInWithGoogle: (selectedRole: AppRole) => Promise<void>
  switchActiveRole: () => void
  signOutUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [appUser, setAppUser] = useState<AppUser | null>(null)
  const [availableRoles, setAvailableRoles] = useState<AppRole[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [authSyncError, setAuthSyncError] = useState<string | null>(null)

  // Handle redirect sign-in result on app initialization
  useEffect(() => {
    const handleRedirectResult = async () => {
      try {
        console.log('[Auth] App initialized, setting up auth listener')
      } catch (error) {
        console.error('[Auth] Initialization error:', error)
      }
    }

    handleRedirectResult()
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('[Auth] Auth state changed:', user?.email ?? 'logged out')
      setFirebaseUser(user)

      if (!user || !user.email) {
        console.log('[Auth] User not logged in, clearing app state')
        setAppUser(null)
        setAvailableRoles([])
        setAuthSyncError(null)
        setIsLoading(false)
        return
      }

      try {
        console.log('[Auth] Starting auth sync for user:', user.email)
        const pendingRole = localStorage.getItem(PENDING_ROLE_KEY) as AppRole | null
        console.log('[Auth] Pending role from localStorage:', pendingRole)

        console.log('[Auth] Syncing user profile...')
        const profile = await syncUserProfile({
          firebaseUid: user.uid,
          email: user.email,
          fullName: user.displayName ?? 'Conference User',
          avatarUrl: user.photoURL ?? undefined,
        })
        console.log('[Auth] Profile synced successfully')

        if (pendingRole) {
          console.log('[Auth] Assigning pending role:', pendingRole)
          await assignSelectedRole(user.uid, pendingRole)
          console.log('[Auth] Pending role assigned')
        }

        console.log('[Auth] Fetching primary role and user roles...')
        const [primaryRole, fetchedRoles] = await Promise.all([
          getPrimaryRole(user.uid),
          getUserRoles(user.uid),
        ])
        console.log('[Auth] Roles fetched - primary:', primaryRole, 'all:', fetchedRoles)

        const uniqueRoles = Array.from(new Set([primaryRole, ...fetchedRoles]))
        const storedRole = localStorage.getItem(getActiveRoleStorageKey(user.uid)) as AppRole | null
        const activeRole =
          (pendingRole && uniqueRoles.includes(pendingRole) && pendingRole) ||
          (storedRole && uniqueRoles.includes(storedRole) && storedRole) ||
          primaryRole

        console.log('[Auth] Active role selected:', activeRole)
        localStorage.setItem(getActiveRoleStorageKey(user.uid), activeRole)
        localStorage.removeItem(PENDING_ROLE_KEY)
        setAvailableRoles(uniqueRoles)
        setAppUser(mapProfileToAppUser(profile, activeRole))
        console.log('[Auth] App user state set successfully')
        setAuthSyncError(null)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown auth sync error'
        console.error('[Auth] Auth sync failed:', error)
        console.error('[Auth] Error details:', message)
        setAvailableRoles([])
        setAuthSyncError(message)
        setAppUser(null)
      } finally {
        setIsLoading(false)
        console.log('[Auth] Auth sync complete, loading state set to false')
      }
    })

    return () => unsubscribe()
  }, [])

  const signInWithGoogle = async (selectedRole: AppRole) => {
    try {
      localStorage.setItem(PENDING_ROLE_KEY, selectedRole)
      console.log('[Auth] Starting popup sign-in with role:', selectedRole)
      await signInWithPopup(auth, googleProvider)
      console.log('[Auth] Popup sign-in completed, auth state change will trigger sync')
    } catch (error) {
      console.error('[Auth] Popup sign-in failed:', error)
      localStorage.removeItem(PENDING_ROLE_KEY)
      throw error
    }
  }

  const signOutUser = async () => {
    await signOut(auth)
    setAppUser(null)
    setAvailableRoles([])
    setFirebaseUser(null)
    setAuthSyncError(null)
  }

  const switchActiveRole = useCallback(() => {
    if (!appUser || availableRoles.length < 2) {
      return
    }

    const currentIndex = availableRoles.indexOf(appUser.role)
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % availableRoles.length
    const nextRole = availableRoles[nextIndex]

    localStorage.setItem(getActiveRoleStorageKey(appUser.firebaseUid), nextRole)
    setAppUser((current) => (current ? { ...current, role: nextRole } : current))
  }, [appUser, availableRoles])

  const value = useMemo(
    () => ({
      appUser,
      firebaseUser,
      availableRoles,
      isLoading,
      authSyncError,
      signInWithGoogle,
      switchActiveRole,
      signOutUser,
    }),
    [appUser, firebaseUser, availableRoles, isLoading, authSyncError, switchActiveRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { AuthContext }
