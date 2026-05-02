import { supabase } from '../lib/supabase'
import type { Review, ReviewAssignment, ReviewRecommendation } from '../types/domain'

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

export const listReviewAssignments = async (
  payload: { firebaseUid: string; reviewerId?: string },
): Promise<ReviewAssignment[]> => {
  const { data, error } = await supabase.rpc('list_review_assignments_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_reviewer_id: payload.reviewerId ?? null,
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error(
        'Review assignments RPC is missing. Apply migration 012_reviewer_read_rpc_bridge.sql.',
      )
    }

    throw new Error(error.message || 'Failed to load review assignments.')
  }

  return (data as ReviewAssignment[] | null) ?? []
}

export const declareConflict = async (
  payload: {
    assignmentId: string
    reason: string
    recused: boolean
    firebaseUid: string
  },
) => {
  const { error } = await supabase.rpc('declare_conflict_for_user', {
    p_firebase_uid: payload.firebaseUid,
    p_assignment_id: payload.assignmentId,
    p_reason: payload.reason,
    p_recused: payload.recused,
  })

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error(
        'Review conflict RPC is missing. Apply migration 013_review_write_rpc_bridge.sql.',
      )
    }

    throw new Error(error.message || 'Failed to declare conflict.')
  }
}

export const submitReview = async (payload: {
  assignmentId: string
  recommendation: ReviewRecommendation
  score: number
  comments: string
  firebaseUid: string
}) => {
  const { data, error } = await supabase
    .rpc('submit_review_for_user', {
      p_firebase_uid: payload.firebaseUid,
      p_assignment_id: payload.assignmentId,
      p_recommendation: payload.recommendation,
      p_score: payload.score,
      p_comments: payload.comments,
    })
    .single<Review>()

  if (error) {
    if (isMissingRpc(error)) {
      throw new Error(
        'Review submission RPC is missing. Apply migration 013_review_write_rpc_bridge.sql.',
      )
    }

    throw new Error(error.message || 'Failed to submit review.')
  }

  return data
}

export const getManuscriptSignedUrl = async (manuscriptPath: string): Promise<string> => {
  const normalizedPath = manuscriptPath.trim()
  if (!normalizedPath) {
    throw new Error('Manuscript path is missing for this submission.')
  }

  const { data, error } = await supabase.storage
    .from('manuscripts')
    .createSignedUrl(normalizedPath, 60 * 60)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to create manuscript access link.')
  }

  return data.signedUrl
}
