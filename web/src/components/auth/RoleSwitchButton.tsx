import { useAuth } from '../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

export const RoleSwitchButton = () => {
  const { appUser, signOutUser } = useAuth()
  const navigate = useNavigate()

  if (!appUser) {
    return null
  }

  const onSwitchUser = async () => {
    await signOutUser()
    navigate('/auth', { replace: true })
  }

  return (
    <button
      type="button"
      className="role-switch-btn"
      onClick={() => void onSwitchUser()}
      title="Sign out and select role again"
    >
      Switch User
    </button>
  )
}
