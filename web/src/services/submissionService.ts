import { supabase } from '../lib/supabase'
import type { Submission } from '../types/domain'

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

export const listSubmissionsEnriched = async (payload: {
  firebaseUid: string
  conferenceId?: string
}): Promise<Submission[]> => {
  const { data, error } = await supabase.rpc('list_submissions_enriched_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId ?? null,
  })

  if (error) {
    if (isMissingRpc(error)) {
      // fallback to plain list if migration not yet applied
      return listSubmissionsForUser(payload)
    }

    throw new Error(error.message || 'Failed to load submissions.')
  }

  return (data as Submission[] | null) ?? []
}

export const listSubmissions = async (_conferenceId?: string): Promise<Submission[]> => {
  void _conferenceId
  throw new Error('Submission listing requires a signed-in user context.')
}

export const listSubmissionsForUser = async (payload: {
  firebaseUid: string
  conferenceId?: string
}): Promise<Submission[]> => {
  const { data, error } = await supabase.rpc('list_submissions_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId ?? null,
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error('Submission list RPC is missing. Apply migration 010_submission_rpc_bridge.sql.')
    }

    throw error
  }

  return (data as Submission[] | null) ?? []
}

export const listSubmissionsByAuthor = async (firebaseUid: string): Promise<Submission[]> => {
  return listSubmissionsForUser({ firebaseUid })
}

export const createSubmission = async (payload: {
  conferenceId: string
  title: string
  abstract: string
  firebaseUid: string
}) => {
  const { data, error } = await supabase.rpc('create_submission_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_conference_id: payload.conferenceId,
    p_title: payload.title,
    p_abstract: payload.abstract,
    p_status: 'submitted',
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error('Submission RPC is missing. Apply migration 010_submission_rpc_bridge.sql.')
    }

    throw error
  }

  return data as Submission
}

export const uploadSubmissionFile = async (payload: {
  submissionId: string
  file: File
  uploadedBy: string
  firebaseUid: string
}) => {
  const extension = payload.file.name.split('.').pop() ?? 'pdf'
  const storagePath = `${payload.uploadedBy}/${payload.submissionId}/${Date.now()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from('manuscripts')
    .upload(storagePath, payload.file, { upsert: false })

  if (uploadError) throw uploadError

  const { error: versionError } = await supabase.rpc('create_submission_version_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_submission_id: payload.submissionId,
    p_manuscript_path: storagePath,
  })

  if (versionError) {
    if (isMissingRpc(versionError)) {
      throw new Error(
        'Submission version RPC is missing. Apply migration 010_submission_rpc_bridge.sql.',
      )
    }

    throw versionError
  }

  return storagePath
}

export const publishDecision = async (payload: {
  submissionId: string
  decidedBy: string
  decision: 'accepted' | 'rejected'
  reason: string
  firebaseUid: string
}) => {
  const { error: decisionError } = await supabase.rpc('publish_decision_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_submission_id: payload.submissionId,
    p_decision: payload.decision,
    p_reason: payload.reason,
    p_decided_by: payload.decidedBy,
  })

  if (decisionError) {
    if (isMissingRpc(decisionError)) {
      throw new Error(
        'Decision publish RPC is missing. Apply migration 014_decision_publish_rpc_bridge.sql.',
      )
    }

    throw decisionError
  }
}

export const getSubmissionDetail = async (payload: {
  firebaseUid: string
  submissionId: string
}) => {
  const { data, error } = await supabase.rpc('get_submission_detail_for_author', {
    p_firebase_uid: payload.firebaseUid,
    p_submission_id: payload.submissionId,
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error(
        'Submission detail RPC is missing. Apply migration 016_author_submission_detail_rpc.sql.',
      )
    }

    throw new Error(error.message || 'Failed to load submission details.')
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data as any
}

export const assignReviewer = async (payload: {
  submissionId: string
  reviewerId: string
  assignedBy: string
  firebaseUid: string
}) => {
  const { error } = await supabase.rpc('assign_reviewer_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_submission_id: payload.submissionId,
    p_reviewer_id: payload.reviewerId,
    p_assigned_by: payload.assignedBy,
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error(
        'Reviewer assignment RPC is missing. Apply migration 011_reviewer_assignment_rpc_bridge.sql.',
      )
    }

    throw error
  }
}
