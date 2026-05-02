import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { AppRole } from '../types/auth'

const roleOptions: Array<{ label: string; value: AppRole }> = [
  { label: 'Author', value: 'author' },
  { label: 'Reviewer', value: 'reviewer' },
  { label: 'Organizer', value: 'organizer' },
  { label: 'Participant', value: 'attendee' },
]

export const AuthPage = () => {
  const { signInWithGoogle, isLoading, authSyncError, appUser } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [selectedRole, setSelectedRole] = useState<AppRole>('author')

  useEffect(() => {
    if (appUser) {
      navigate('/app/dashboard', { replace: true })
    }
  }, [appUser, navigate])

  const mapAuthError = (authError: unknown): string => {
    const code =
      typeof authError === 'object' && authError !== null && 'code' in authError
        ? String((authError as { code?: unknown }).code)
        : ''

    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not authorized in Firebase Auth. Add localhost in Firebase Authentication -> Settings -> Authorized domains.'
    }

    if (code === 'auth/invalid-api-key') {
      return 'Invalid Firebase API key. Check VITE_FIREBASE_API_KEY in web/.env.local.'
    }

    if (code === 'auth/configuration-not-found') {
      return 'Google provider is not enabled in Firebase. Enable Google in Firebase Authentication -> Sign-in method.'
    }

    if (code === 'auth/popup-closed-by-user') {
      return 'The Google sign-in popup was closed before completing login.'
    }

    if (code === 'auth/network-request-failed') {
      return 'Network issue during sign-in. Check internet connection and retry.'
    }

    return `Google sign-in failed. ${code || 'Unknown error.'}`
  }

  const handleSignIn = async () => {
    try {
      setError(null)
      console.log('[AuthPage] Starting sign-in with role:', selectedRole)
      await signInWithGoogle(selectedRole)
      // Popup sign-in returns directly; onAuthStateChanged will fire and navigate automatically
      console.log('[AuthPage] Popup sign-in returned, waiting for auth state update')
    } catch (authError) {
      console.error('[AuthPage] Sign-in error:', authError)
      setError(mapAuthError(authError))
    }
  }

  return (
    <main className="atelier-auth">
      <section className="atelier-brand">
        <div>
          <div className="atelier-logo-row">
            <div className="atelier-logo-mark">✦</div>
            <span>KConference</span>
          </div>
          <h1>
            The <em>Atelier</em> of Academic Progress.
          </h1>
          <p>
            Where researchers, reviewers, and innovators orchestrate the future of
            knowledge. Join the elite network of academic luminaries.
          </p>
        </div>
      </section>

      <section className="atelier-panel-wrap">
        <div className="atelier-panel">
          <h2>Create Account</h2>
          <p className="subtitle">Step into the professional ecosystem.</p>

          <div>
            <label>Select your role</label>
            <div className="role-grid" role="radiogroup" aria-label="Select your role">
              {roleOptions.map((role) => (
                <button
                  key={role.value}
                  type="button"
                  className={selectedRole === role.value ? 'is-active' : ''}
                  onClick={() => setSelectedRole(role.value)}
                  aria-pressed={selectedRole === role.value}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          {error ? <p className="atelier-error">{error}</p> : null}
          {authSyncError ? (
            <p className="atelier-error">Account sync failed: {authSyncError}</p>
          ) : null}

          <button
            className="atelier-google-btn"
            onClick={handleSignIn}
            disabled={isLoading}
            type="button"
          >
            Continue with Google
          </button>

          <p className="atelier-note">
            Google OAuth only.
          </p>
        </div>
      </section>
    </main>
  )
}
