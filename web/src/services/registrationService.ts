import { supabase } from '../lib/supabase'
import type { Conference, Registration, RegistrationStatus } from '../types/domain'

export interface ParticipantConference extends Conference {
  registrationStatus: RegistrationStatus | null
}

const formatSupabaseRpcError = (error: unknown, rpcName: string): Error => {
  if (error instanceof Error) {
    return error
  }

  if (typeof error === 'object' && error !== null) {
    const maybeError = error as {
      code?: unknown
      message?: unknown
      details?: unknown
    }

    const code = typeof maybeError.code === 'string' ? maybeError.code : ''
    const message =
      typeof maybeError.message === 'string' ? maybeError.message : 'Unknown Supabase error'
    const details = typeof maybeError.details === 'string' ? maybeError.details : ''

    const rpcMissing =
      code === 'PGRST202' ||
      details.toLowerCase().includes('could not find the function') ||
      message.toLowerCase().includes('could not find the function')

    if (rpcMissing) {
      return new Error(
        `Supabase RPC ${rpcName} is missing. Apply migration 019_registration_rpc_bridge.sql and retry.`,
      )
    }

    return new Error(message)
  }

  return new Error(`Supabase RPC ${rpcName} failed with an unknown error`)
}

export const listParticipantConferences = async (
  firebaseUid: string,
): Promise<ParticipantConference[]> => {
  const [{ data: conferenceRows, error: conferenceError }, { data: registrationRows, error: registrationError }] =
    await Promise.all([
      supabase
        .from('conferences')
        .select('id, title, slug, description, start_at, end_at, status, created_by, created_at')
        .neq('status', 'draft')
        .order('start_at', { ascending: true }),
      supabase.rpc('list_registrations_for_user', {
        p_firebase_uid: firebaseUid,
      }),
    ])

  if (conferenceError) throw conferenceError
  if (registrationError) throw formatSupabaseRpcError(registrationError, 'list_registrations_for_user')

  const registrations = (registrationRows as Registration[] | null) ?? []
  const registrationByConferenceId = new Map(
    registrations.map((registration) => [registration.conference_id, registration.status]),
  )

  return ((conferenceRows as Conference[] | null) ?? []).map((conference) => ({
    ...conference,
    registrationStatus: registrationByConferenceId.get(conference.id) ?? null,
  }))
}

export const registerForConference = async (payload: {
  conferenceId: string
  firebaseUid: string
}) => {
  const { error } = await supabase.rpc('register_for_conference_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'register_for_conference_for_user')
}

export const cancelConferenceRegistration = async (payload: {
  conferenceId: string
  firebaseUid: string
}) => {
  const { error } = await supabase.rpc('cancel_conference_registration_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'cancel_conference_registration_for_user')
}
