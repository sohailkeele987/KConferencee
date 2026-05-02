import { supabase } from '../lib/supabase'
import type { Conference, ConferenceStatus } from '../types/domain'

const directConferenceSelect = async (createdByUserId?: string): Promise<Conference[]> => {
  let query = supabase
    .from('conferences')
    .select('id, title, slug, description, start_at, end_at, status, created_by, created_at')
    .neq('status', 'draft')
    .order('created_at', { ascending: false })

  if (createdByUserId) {
    query = query.eq('created_by', createdByUserId)
  }

  const { data, error } = await query

  if (error) throw error
  return (data as Conference[] | null) ?? []
}

const isMissingRpc = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) return false

  const maybeError = error as { code?: unknown; message?: unknown; details?: unknown }
  const code = typeof maybeError.code === 'string' ? maybeError.code : ''
  const message = typeof maybeError.message === 'string' ? maybeError.message : ''
  const details = typeof maybeError.details === 'string' ? maybeError.details : ''

  return (
    code === 'PGRST202' ||
    message.toLowerCase().includes('could not find the function') ||
    details.toLowerCase().includes('could not find the function')
  )
}

export const listConferences = async (): Promise<Conference[]> => {
  const { data, error } = await supabase.rpc('list_conferences_for_user', {
    p_firebase_uid: null,
  })

  if (error) {
    if (isMissingRpc(error)) {
      return directConferenceSelect()
    }

    throw error
  }

  return (data as Conference[] | null) ?? []
}

export const listConferencesForUser = async (
  firebaseUid: string,
  appUserId?: string,
): Promise<Conference[]> => {
  const { data, error } = await supabase.rpc('list_conferences_for_user', {
    p_firebase_uid: firebaseUid,
  })

  if (error) {
    if (isMissingRpc(error)) {
      if (!appUserId) {
        return []
      }

      return directConferenceSelect(appUserId)
    }

    throw error
  }

  return (data as Conference[] | null) ?? []
}

export const createConference = async (payload: {
  firebaseUid: string
  title: string
  description: string
  startAt: string
  endAt: string
  status: ConferenceStatus
}) => {
  const { data, error } = await supabase.rpc('create_conference_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_title: payload.title,
    p_description: payload.description,
    p_start_at: payload.startAt,
    p_end_at: payload.endAt,
    p_status: payload.status,
  })

  if (error) throw error
  return data as Conference
}

export const updateConferenceStatus = async (payload: {
  firebaseUid: string
  conferenceId: string
  status: ConferenceStatus
}) => {
  const { error } = await supabase.rpc('update_conference_status_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_status: payload.status,
  })

  if (error) throw error
}
