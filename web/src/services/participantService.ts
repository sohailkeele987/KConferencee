import { supabase } from '../lib/supabase'
import type {
  Announcement,
  ConferenceSession,
  ConferenceSubmissionPreview,
  ParticipantDocument,
  ParticipantFeedback,
} from '../types/domain'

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
        `Supabase RPC ${rpcName} is missing. Apply migration 020_participant_experience_rpc.sql and retry.`,
      )
    }

    return new Error(message)
  }

  return new Error(`Supabase RPC ${rpcName} failed with an unknown error`)
}

export const listConferenceSessions = async (payload: {
  firebaseUid: string
  conferenceId: string
}): Promise<ConferenceSession[]> => {
  const { data, error } = await supabase.rpc('list_conference_sessions_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'list_conference_sessions_for_user')
  return (data as ConferenceSession[] | null) ?? []
}

export const upsertConferenceSession = async (payload: {
  firebaseUid: string
  conferenceId: string
  title: string
  startsAt: string
  endsAt: string
  room?: string
  onlineLink?: string
  sessionId?: string
}) => {
  const { error } = await supabase.rpc('upsert_conference_session_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_title: payload.title,
    p_starts_at: payload.startsAt,
    p_ends_at: payload.endsAt,
    p_room: payload.room ?? null,
    p_online_link: payload.onlineLink ?? null,
    p_session_id: payload.sessionId ?? null,
  })

  if (error) throw formatSupabaseRpcError(error, 'upsert_conference_session_for_user')
}

export const deleteConferenceSession = async (payload: {
  firebaseUid: string
  conferenceId: string
  sessionId: string
}) => {
  const { error } = await supabase.rpc('delete_conference_session_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_session_id: payload.sessionId,
  })

  if (error) throw formatSupabaseRpcError(error, 'delete_conference_session_for_user')
}

export const listConferenceAnnouncements = async (payload: {
  firebaseUid: string
  conferenceId: string
}): Promise<Announcement[]> => {
  const { data, error } = await supabase.rpc('list_conference_announcements_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'list_conference_announcements_for_user')
  return (data as Announcement[] | null) ?? []
}

export const publishConferenceAnnouncement = async (payload: {
  firebaseUid: string
  conferenceId: string
  title: string
  body: string
}) => {
  const { error } = await supabase.rpc('publish_conference_announcement_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_title: payload.title,
    p_body: payload.body,
  })

  if (error) throw formatSupabaseRpcError(error, 'publish_conference_announcement_for_user')
}

export const upsertConferenceAnnouncement = async (payload: {
  firebaseUid: string
  conferenceId: string
  title: string
  body: string
  announcementId?: string
}) => {
  const { error } = await supabase.rpc('upsert_conference_announcement_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_title: payload.title,
    p_body: payload.body,
    p_announcement_id: payload.announcementId ?? null,
  })

  if (error) throw formatSupabaseRpcError(error, 'upsert_conference_announcement_for_user')
}

export const deleteConferenceAnnouncement = async (payload: {
  firebaseUid: string
  conferenceId: string
  announcementId: string
}) => {
  const { error } = await supabase.rpc('delete_conference_announcement_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_announcement_id: payload.announcementId,
  })

  if (error) throw formatSupabaseRpcError(error, 'delete_conference_announcement_for_user')
}

export const submitParticipantFeedback = async (payload: {
  firebaseUid: string
  conferenceId: string
  rating: number
  comments: string
}) => {
  const { error } = await supabase.rpc('submit_conference_feedback_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_rating: payload.rating,
    p_comments: payload.comments,
  })

  if (error) throw formatSupabaseRpcError(error, 'submit_conference_feedback_for_user')
}

export const listConferenceFeedback = async (payload: {
  firebaseUid: string
  conferenceId: string
}): Promise<ParticipantFeedback[]> => {
  const enrichedResult = await supabase.rpc('list_conference_feedback_enriched_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (!enrichedResult.error) {
    return (enrichedResult.data as ParticipantFeedback[] | null) ?? []
  }

  const fallbackResult = await supabase.rpc('list_conference_feedback_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (fallbackResult.error) {
    throw formatSupabaseRpcError(fallbackResult.error, 'list_conference_feedback_enriched_for_user')
  }

  return (((fallbackResult.data as ParticipantFeedback[] | null) ?? []).map((row) => ({
    ...row,
    participant_name: null,
  })))
}

export const listConferenceSubmissionsForParticipant = async (payload: {
  firebaseUid: string
  conferenceId: string
}): Promise<ConferenceSubmissionPreview[]> => {
  const { data, error } = await supabase.rpc('list_conference_submissions_for_participant', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'list_conference_submissions_for_participant')
  return (data as ConferenceSubmissionPreview[] | null) ?? []
}

export const uploadParticipantDocument = async (payload: {
  firebaseUid: string
  conferenceId: string
  file: File
  title: string
}) => {
  const extension = payload.file.name.split('.').pop() ?? 'pdf'
  const safeTitle = payload.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const storagePath = `participant-documents/${payload.firebaseUid}/${payload.conferenceId}/${Date.now()}-${safeTitle}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from('supplementary')
    .upload(storagePath, payload.file, { upsert: false })

  if (uploadError) throw uploadError

  const { error: writeError } = await supabase.rpc('create_participant_document_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_title: payload.title,
    p_file_path: storagePath,
  })

  if (writeError) throw formatSupabaseRpcError(writeError, 'create_participant_document_for_user')
}

export const listParticipantDocumentsForUser = async (payload: {
  firebaseUid: string
  conferenceId: string
}): Promise<ParticipantDocument[]> => {
  const { data, error } = await supabase.rpc('list_participant_documents_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
  })

  if (error) throw formatSupabaseRpcError(error, 'list_participant_documents_for_user')
  return (data as ParticipantDocument[] | null) ?? []
}

export const getSupplementarySignedUrl = async (filePath: string): Promise<string> => {
  const normalizedPath = filePath.trim()
  if (!normalizedPath) {
    throw new Error('Document path is missing.')
  }

  const { data, error } = await supabase.storage
    .from('supplementary')
    .createSignedUrl(normalizedPath, 60 * 60)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to create document access link.')
  }

  return data.signedUrl
}
