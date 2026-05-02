# KConference A-to-Z Test Guide

This guide explains how to test the full application end-to-end across all roles:
- admin
- organizer
- author
- reviewer
- attendee (participant)
- speaker

It is written for local testing with Firebase Google OAuth + Supabase.

## 1. Prerequisites

- Firebase project with Google sign-in enabled.
- Supabase project linked to this app.
- Local env file configured in `.env.local`.
- Node modules installed.

Run:

```bash
npm install
npx supabase db push
npm run dev
```

Optional seed:

```bash
npx supabase db query < supabase/seed.sql
```

## 2. Verify Setup Before Role Testing

1. Open `/auth`.
2. Select any role and sign in with Google.
3. Confirm no auth sync error appears.
4. Confirm `users` table has your Firebase UID row.
5. Confirm role rows exist in `user_roles` after role selection.

Quick SQL checks in Supabase SQL Editor:

```sql
select id, firebase_uid, email, full_name, created_at
from public.users
order by created_at desc
limit 20;

select ur.user_id, ur.role, u.email
from public.user_roles ur
join public.users u on u.id = ur.user_id
order by ur.granted_at desc
limit 50;
```

## 3. Role Switch Behavior Test

Expected behavior now:
- The top bar button is `Switch User`.
- Clicking it signs out and sends user to `/auth`.
- User selects role again and logs into that role dashboard.

Test steps:

1. Log in as organizer.
2. Click `Switch User`.
3. Confirm redirect to login screen.
4. Select author role and sign in.
5. Confirm author dashboard/submissions UI loads.

## 4. Organizer A-to-Z Tests

### 4.1 Organizer Dashboard

1. Login as organizer.
2. Open dashboard.
3. Create a conference with valid title, description, dates, status.
4. Confirm new conference appears in list.
5. Change status to `published`.
6. Confirm status update persists after refresh.

Expected DB:

```sql
select id, title, status, start_at, end_at, created_at
from public.conferences
order by created_at desc
limit 20;
```

### 4.2 Conference Hub

1. Open conferences page.
2. Create another conference.
3. Update status among draft/published/ongoing/completed.
4. Confirm no permission errors.

### 4.3 Submissions Operations

1. Open submissions page as organizer.
2. Confirm submission queue loads.
3. Assign a reviewer manually.
4. Use auto-assign.
5. Confirm assignment appears in review assignments table.

Expected DB:

```sql
select submission_id, reviewer_id, conflict_declared, is_recused, assigned_at
from public.review_assignments
order by assigned_at desc
limit 20;
```

### 4.4 Review Oversight

1. Open reviews page as organizer.
2. Verify filters work:
- conference
- reviewer
- submission status
- conflict state
- search
3. Select assignment and mark conflict/recuse.
4. Confirm assignment state updates.

### 4.5 Decisions

1. Open decisions page.
2. Pick a submission.
3. Publish `accepted` or `rejected` with reason.
4. Confirm submission status updates.

Expected DB:

```sql
select d.submission_id, d.decision, d.decision_reason, d.created_at
from public.decisions d
order by d.created_at desc
limit 20;

select id, title, status
from public.submissions
order by created_at desc
limit 20;
```

### 4.6 Reports

1. Open reports page.
2. Check counters update after running prior test actions.

## 5. Author A-to-Z Tests

### 5.1 Author Dashboard

1. Switch user, select author role, login.
2. Confirm author-themed dashboard appears.
3. Verify cards reflect submission totals.

### 5.2 New Submission

1. Open submissions page.
2. Fill title + abstract.
3. Select published conference.
4. Upload PDF manuscript.
5. Submit.
6. Confirm item appears in recent manuscripts.

Expected DB:

```sql
select id, conference_id, title, status, corresponding_author_id, created_at
from public.submissions
order by created_at desc
limit 20;

select submission_id, version_no, manuscript_path, uploaded_by, created_at
from public.submission_versions
order by created_at desc
limit 20;
```

## 6. Reviewer A-to-Z Tests

### 6.1 Reviewer Dashboard

1. Switch user, select reviewer role, login.
2. Confirm reviewer dashboard appears.
3. Verify counts for active/conflicts/recused.

### 6.2 Review Desk

1. Open reviews page.
2. Use reviewer filters:
- queue state
- search
3. Submit a review (recommendation + score + comments).
4. Declare conflict for another assignment.
5. Confirm queue badges update.

Expected DB:

```sql
select assignment_id, recommendation, scores, comments, submitted_at
from public.reviews
order by submitted_at desc
limit 20;

select id, conflict_declared, conflict_reason, is_recused
from public.review_assignments
order by assigned_at desc
limit 20;
```

## 7. Participant/Speaker A-to-Z Tests

### 7.1 Participant Dashboard

1. Switch user, select attendee (participant) role, login.
2. Confirm participant-themed dashboard appears.
3. Verify visible conference feed (non-draft only).

### 7.2 Registrations Page

1. Open My Registrations.
2. Test filters:
- registration status
- search by conference text
3. Register for a conference.
4. Confirm status becomes `registered`.
5. Cancel registration.
6. Confirm status becomes `cancelled`.

Expected DB:

```sql
select conference_id, user_id, status, checked_in_at, created_at
from public.registrations
order by created_at desc
limit 30;
```

## 8. Admin Smoke Tests

1. Switch user, select admin role, login.
2. Confirm admin routes are visible.
3. Verify access to organizer pages and admin page.
4. Verify no forbidden errors on admin-only areas.

## 9. Full End-to-End Scenario (Single Flow)

Run this in order to validate the complete product flow:

1. Organizer creates and publishes conference.
2. Author submits manuscript to that conference.
3. Organizer assigns reviewer.
4. Reviewer submits review.
5. Organizer publishes decision.
6. Participant registers for conference.
7. Organizer reports reflect updated totals.

## 10. Regression Checklist

Run after each major change:

1. Google login works from `/auth`.
2. `Switch User` returns to role selection screen.
3. Role-based dashboard loads correctly after login.
4. Organizer create/update conference still works.
5. Author submission and PDF upload still works.
6. Reviewer review submit/conflict works.
7. Participant registration works.
8. Lint/build pass:

```bash
npm run lint
npm run build
```

## 11. Troubleshooting

### Error: RPC missing

Run migrations:

```bash
npx supabase db push
```

### Error: login succeeds but sync fails

Check migrations `003` to `007` are applied.

### Error: role not switching as expected

Use `Switch User`, pick role on login screen, and sign in again.

### Error: no conferences visible for author/participant

Ensure organizer created a conference and status is not `draft`.

---

Use this document as your acceptance checklist for demos and final submission testing.
