import { supabase } from '../lib/supabase'
import type { AppRole, AppUser } from '../types/auth'

interface SupabaseProfile {
  id: string
  firebase_uid: string
  email: string
  full_name: string
  avatar_url: string | null
}

export interface RoleMember {
  id: string
  fullName: string
  email: string
}

const ROLE_SELECTIONS: AppRole[] = ['author', 'reviewer', 'organizer', 'attendee']

const formatSupabaseRpcError = (error: unknown, rpcName: string): Error => {
  if (error instanceof Error) {
    return error
  }

  if (typeof error === 'object' && error !== null) {
    const maybeError = error as {
      code?: unknown
      message?: unknown
      details?: unknown
      hint?: unknown
      status?: unknown
    }

    const code = typeof maybeError.code === 'string' ? maybeError.code : ''
    const message =
      typeof maybeError.message === 'string' ? maybeError.message : 'Unknown Supabase error'
    const details = typeof maybeError.details === 'string' ? maybeError.details : ''
    const hint = typeof maybeError.hint === 'string' ? maybeError.hint : ''
    const status =
      typeof maybeError.status === 'number' ? String(maybeError.status) : ''

    const rpcMissing =
      code === 'PGRST202' ||
      details.toLowerCase().includes('could not find the function') ||
      message.toLowerCase().includes('could not find the function')

    if (rpcMissing) {
      return new Error(
        `Supabase RPC ${rpcName} is missing. Run migrations (including 003_auth_bridge_functions.sql) and retry.`,
      )
    }

    const composed = [
      `Supabase RPC ${rpcName} failed`,
      status ? `status=${status}` : '',
      code ? `code=${code}` : '',
      message,
      details,
      hint,
    ]
      .filter(Boolean)
      .join(' | ')

    return new Error(composed)
  }

  return new Error(`Supabase RPC ${rpcName} failed with an unknown error`) 
}

export const syncUserProfile = async (payload: {
  firebaseUid: string
  email: string
  fullName: string
  avatarUrl?: string
}) => {
  const { data, error } = await supabase.rpc('upsert_user_profile', {
    p_firebase_uid: payload.firebaseUid,
    p_email: payload.email,
    p_full_name: payload.fullName,
    p_avatar_url: payload.avatarUrl ?? null,
  })

  if (error) {
    throw formatSupabaseRpcError(error, 'upsert_user_profile')
  }

  const profile = (data as SupabaseProfile[] | null)?.[0]
  if (!profile) {
    throw new Error('Failed to retrieve user profile from RPC response')
  }

  return profile
}

export const getPrimaryRole = async (firebaseUid: string): Promise<AppRole> => {
  const { data, error } = await supabase.rpc('get_user_primary_role', {
    p_firebase_uid: firebaseUid,
  })

  if (error) {
    throw formatSupabaseRpcError(error, 'get_user_primary_role')
  }

  return (data as AppRole | null) ?? 'attendee'
}

export const assignSelectedRole = async (
  firebaseUid: string,
  selectedRole: AppRole,
): Promise<void> => {
  if (!ROLE_SELECTIONS.includes(selectedRole)) {
    return
  }

  const { error } = await supabase.rpc('assign_user_selected_role', {
    p_firebase_uid: firebaseUid,
    p_role: selectedRole,
  })

  if (error) {
    throw formatSupabaseRpcError(error, 'assign_user_selected_role')
  }
}

export const getUserRoles = async (firebaseUid: string): Promise<AppRole[]> => {
  const { data, error } = await supabase.rpc('get_user_roles', {
    p_firebase_uid: firebaseUid,
  })

  if (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : ''

    // Backward compatibility: old function version with DISTINCT+ORDER BY bug.
    if (code === '42P10') {
      return []
    }

    const formatted = formatSupabaseRpcError(error, 'get_user_roles')

    // Backward compatibility: if migration 006 is not applied yet, do not block login.
    if (formatted.message.includes('is missing')) {
      return []
    }

    throw formatted
  }

  const roles = ((data as AppRole[] | null) ?? []).filter(Boolean)
  return roles.length > 0 ? roles : ['attendee']
}

export const mapProfileToAppUser = (
  profile: SupabaseProfile,
  role: AppRole,
): AppUser => ({
  id: profile.id,
  firebaseUid: profile.firebase_uid,
  email: profile.email,
  fullName: profile.full_name,
  avatarUrl: profile.avatar_url ?? undefined,
  role,
})

export const listMembersByRole = async (role: AppRole): Promise<RoleMember[]> => {
  const { data, error } = await supabase.rpc('list_members_by_role', {
    p_role: role,
  })

  if (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : ''

    // If migration is not applied yet, return empty rather than breaking page loads.
    if (code === 'PGRST202') {
      return []
    }

    throw error
  }

  return ((data as Array<{ id: string; full_name: string; email: string }> | null) ?? []).map((user) => ({
    id: user.id as string,
    fullName: user.full_name as string,
    email: user.email as string,
  }))
}
