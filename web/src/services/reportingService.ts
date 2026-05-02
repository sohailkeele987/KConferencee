import { supabase } from '../lib/supabase'

export interface DashboardReport {
  conferences: number
  submissions: number
  submittedByAuthors: number
  accepted: number
  rejected: number
  underReview: number
  underReviewInProgress: number
  reviewComplete: number
  decisionsPublished: number
  reviewsSubmitted: number
}

export const getDashboardReport = async (): Promise<DashboardReport> => {
  const { data, error } = await supabase.rpc('get_dashboard_report_summary')

  if (error) {
    throw new Error(
      error.message.includes('get_dashboard_report_summary')
        ? 'Report summary RPC is missing. Please apply migration 018_dashboard_report_summary_rpc.sql.'
        : error.message,
    )
  }

  const row = Array.isArray(data) ? data[0] : data

  if (!row) {
    return {
      conferences: 0,
      submissions: 0,
      submittedByAuthors: 0,
      accepted: 0,
      rejected: 0,
      underReview: 0,
      underReviewInProgress: 0,
      reviewComplete: 0,
      decisionsPublished: 0,
      reviewsSubmitted: 0,
    }
  }

  return {
    conferences: Number(row.conferences ?? 0),
    submissions: Number(row.submissions ?? 0),
    submittedByAuthors: Number(row.submitted_by_authors ?? 0),
    accepted: Number(row.accepted ?? 0),
    rejected: Number(row.rejected ?? 0),
    underReview: Number(row.under_review ?? 0),
    underReviewInProgress: Number(row.under_review_in_progress ?? 0),
    reviewComplete: Number(row.review_complete ?? 0),
    decisionsPublished: Number(row.decisions_published ?? 0),
    reviewsSubmitted: Number(row.reviews_submitted ?? 0),
  }
}
