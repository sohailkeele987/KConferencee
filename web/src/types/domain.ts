export type ConferenceStatus = 'draft' | 'published' | 'ongoing' | 'completed'
export type SubmissionStatus = 'draft' | 'submitted' | 'under_review' | 'accepted' | 'rejected'
export type ReviewRecommendation =
  | 'accept'
  | 'weak_accept'
  | 'borderline'
  | 'weak_reject'
  | 'reject'
export type RegistrationStatus =
  | 'registered'
  | 'waitlisted'
  | 'checked_in'
  | 'cancelled'

export interface Conference {
  id: string
  title: string
  slug: string
  description: string | null
  start_at: string
  end_at: string
  status: ConferenceStatus
  created_by: string
  created_at: string
}

export interface Submission {
  id: string
  conference_id: string
  title: string
  abstract: string
  status: SubmissionStatus
  corresponding_author_id: string
  submitted_at: string | null
  created_at: string
  updated_at?: string
  // enriched fields from list_submissions_enriched_for_user
  review_count?: number
  submitted_review_count?: number
  has_decision?: boolean
}

export interface ReviewAssignment {
  id: string
  submission_id: string
  reviewer_id: string
  assigned_by?: string
  conflict_declared: boolean
  conflict_reason: string | null
  is_recused: boolean
  assigned_at?: string
  submission_title?: string
  submission_abstract?: string
  submission_status?: SubmissionStatus
  conference_id?: string
  conference_title?: string
  manuscript_path?: string | null
  review_id?: string | null
  review_recommendation?: ReviewRecommendation | null
  review_comments?: string | null
  review_submitted_at?: string | null
  review_score?: number | null
}

export interface Review {
  id: string
  assignment_id: string
  recommendation: ReviewRecommendation
  comments: string | null
  submitted_at: string
}

export interface SubmissionReview {
  id: string
  recommendation: ReviewRecommendation
  score: number | null
  comments: string | null
  submitted_at: string
}

export interface SubmissionDecision {
  decision: SubmissionStatus
  decision_reason: string | null
  created_at: string
}

export interface SubmissionDetail {
  submission: {
    id: string
    title: string
    abstract: string
    status: SubmissionStatus
    submitted_at: string | null
    created_at: string
  }
  conference: {
    id: string
    title: string
    description: string | null
    status: ConferenceStatus
    start_at: string
    end_at: string
  }
  manuscript_path: string | null
  reviews: SubmissionReview[]
  decision: SubmissionDecision | null
}

export interface Registration {
  id: string
  conference_id: string
  user_id: string
  status: RegistrationStatus
  checked_in_at: string | null
  created_at: string
}

export interface ConferenceSession {
  id: string
  conference_id: string
  title: string
  starts_at: string
  ends_at: string
  room: string | null
  online_link: string | null
}

export interface Announcement {
  id: string
  conference_id: string
  title: string
  body: string
  created_by: string
  created_at: string
}

export interface ParticipantFeedback {
  id: string
  conference_id: string
  user_id: string
  participant_name?: string | null
  rating: number
  comments: string | null
  created_at: string
}

export interface ConferenceSubmissionPreview {
  id: string
  title: string
  abstract: string
  status: SubmissionStatus
  submitted_at: string | null
  manuscript_path: string | null
  conference_title: string
  conference_description: string | null
}

export interface ParticipantDocument {
  id: string
  conference_id: string
  user_id: string
  title: string
  file_path: string
  created_at: string
}
