# KConference Scenario Alignment

This document maps the coursework assessment scenario to the current KConference implementation.

## Scenario Summary

The platform must support:
- conference setup
- paper submission
- peer review
- scheduling and event operations
- participant registration
- communications and updates
- reporting
- multiple roles with clear workflows
- in-person, online, or hybrid operation

## Role Coverage Matrix

### Authors

Scenario needs:
- submit papers
- track submission status
- receive reviewer feedback
- view acceptance/rejection decisions

Current implementation:
- Implemented: Google login with author role selection
- Implemented: author dashboard
- Implemented: new submission flow
- Implemented: manuscript PDF upload
- Implemented: submission status visibility in author pages
- Implemented: decision status reflected through submission state
- Partial: detailed reviewer feedback display is not yet surfaced in a dedicated author feedback page

Relevant pages:
- `/app/dashboard`
- `/app/submissions`

Relevant data:
- `submissions`
- `submission_versions`
- `decisions`
- `reviews`

### Reviewers

Scenario needs:
- access assigned papers
- provide structured reviews using rubrics
- declare conflicts of interest
- submit recommendations

Current implementation:
- Implemented: reviewer dashboard
- Implemented: review desk
- Implemented: recommendation selection
- Implemented: numeric score submission
- Implemented: conflict declaration and recusal
- Implemented: reviewer filters on assignment queue
- Partial: rubric criteria UI is simplified to score + recommendation rather than dynamic rubric rendering

Relevant pages:
- `/app/dashboard`
- `/app/reviews`

Relevant data:
- `review_assignments`
- `reviews`

### Organisers

Scenario needs:
- configure the event
- manage submissions and reviews
- publish schedules
- oversee registrations
- generate reports

Current implementation:
- Implemented: organizer dashboard
- Implemented: create conference
- Implemented: update conference status
- Implemented: manage submissions and assign reviewers
- Implemented: review oversight with filters
- Implemented: publish decisions
- Implemented: reporting dashboard
- Partial: session scheduling UI is not yet exposed as a dedicated page
- Partial: participant registration oversight exists in data model but not yet in a dedicated organizer registration management page

Relevant pages:
- `/app/dashboard`
- `/app/conferences`
- `/app/submissions`
- `/app/reviews`
- `/app/decisions`
- `/app/reports`

Relevant data:
- `conferences`
- `review_assignments`
- `reviews`
- `decisions`
- `registrations`
- `sessions`

### Participants

Scenario needs:
- register
- access programme details
- join sessions (online or in person)
- receive updates
- provide feedback

Current implementation:
- Implemented: participant dashboard
- Implemented: conference feed for published/ongoing/completed events
- Implemented: registration page with register/cancel flow
- Implemented: registration filters and search
- Partial: detailed programme/session schedule page is not yet implemented
- Partial: announcements/notifications UI is not yet implemented
- Partial: participant feedback form is not yet implemented

Relevant pages:
- `/app/dashboard`
- `/app/registrations`

Relevant data:
- `registrations`
- `conferences`
- `sessions`
- `announcements`
- `notifications`

### Keynote Speakers / Sponsors

Scenario notes:
- optional extension

Current implementation:
- Speaker role exists in role model and participant-style dashboard access
- Dedicated keynote slot management is not yet implemented
- Sponsor session and sponsor analytics features are not yet implemented

## System Workflow Coverage

### 1. Event Setup
- Implemented: organizers create and publish conferences
- Partial: dedicated session scheduling UI pending

### 2. Submission Workflow
- Implemented: authors create submissions and upload manuscripts
- Implemented: organizers can view submission queue

### 3. Peer Review Workflow
- Implemented: organizers assign reviewers
- Implemented: reviewers submit reviews and declare conflicts
- Implemented: organizers oversee assignments and conflicts

### 4. Decision Workflow
- Implemented: organizers publish accept/reject decisions
- Implemented: decision updates propagate to submission status

### 5. Registration Workflow
- Implemented: participants can register/cancel
- Partial: organizer registration monitoring UI pending

### 6. Communications
- Partial: announcements and notifications are modeled in schema but not yet exposed in dedicated pages

### 7. Reporting
- Implemented: organizer reporting dashboard for conferences, submissions, reviews, accepted, rejected, under review

### 8. Hybrid / Online / In-Person Support
- Implemented at schema level: `conferences.mode` supports hybrid configuration
- Partial: explicit UI for online links, rooms, and live session joining is not yet exposed

## What Already Matches the Assessment Well

The application now strongly matches the core assessment scenario in these areas:
- multi-role access model
- protected role-aware dashboards
- organizer event creation
- author submission workflow
- reviewer evaluation workflow
- participant registration workflow
- role switching / switch user flow
- reporting and review oversight
- Supabase-backed persistence and Firebase-authenticated login

## Remaining Gaps To Reach Full Scenario Completeness

These are the main remaining extensions if you want the app to match the assessment at a fully comprehensive level:
- session scheduling page
- programme details page
- announcements / notifications pages
- participant feedback page
- organizer registration management page
- keynote speaker management
- sponsor session / sponsor analytics
- richer rubric configuration and rubric-driven review forms

## Recommended Next Milestone

If the goal is to match the scenario even more closely, the best next feature set is:
1. session scheduling and programme page
2. announcements and notifications UI
3. participant feedback form
4. organizer registration management page

These four additions would close most of the remaining scenario gaps.
