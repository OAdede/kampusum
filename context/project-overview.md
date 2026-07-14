# Kampüsüm — Project overview

## Problem

Students currently discover lessons, events, communities, shared notes, and
campus announcements through disconnected chat groups and social feeds. Kampüsüm
brings the daily student experience into one searchable, personal campus hub.

## Audience and main job

- Audience: students, graduates, and staff across universities; the product is
  institution-independent while every content query is campus-scoped.
- Main job: answer “What matters on campus today?” and make the next action easy.

## MVP

- LinkedIn OpenID Connect sign-in through Auth.js / NextAuth v5.
- First-login onboarding with a current YÖK Atlas institution catalog.
- Personal dashboard with today’s schedule, announcements, and activity feed.
- User-created campus events and RSVP state.
- User-created student communities and join state.
- Course resources with bookmarks and Cloudflare R2 file uploads.
- Student profile with faculty, department, year, skills, and LinkedIn identity.
- Responsive desktop shell and mobile bottom navigation.

## Technical architecture

- Next.js 16 App Router, React 19, strict TypeScript.
- Server Components for route data; small Client Components for interactions.
- Neon PostgreSQL through Prisma 7 and `@prisma/adapter-pg`.
- Auth.js v5 with the LinkedIn OIDC provider and Prisma adapter.
- Cloudflare R2 through the AWS S3-compatible SDK.
- Tailwind CSS v4 and shadcn/ui primitives.
- Zod validation, Vitest unit tests, route-level authorization.
- Shared-table multi-tenancy with `universityId` authorization at every local
  read and mutation boundary; explicitly global editorial content uses
  `ContentScope.GLOBAL`. R2 objects use campus-prefixed protected paths.
- Durable PostgreSQL background jobs for account deletion and official RSS/ICS
  event ingestion; imported events require moderator approval before publishing.
- Immutable report evidence snapshots survive content and account deletion.

## Identity and verification boundary

LinkedIn's self-service OpenID Connect claims include basic profile fields but
not education history. A LinkedIn session is therefore treated as account
authentication, not proof of student status. Campus membership starts as
`SELF_DECLARED`; the schema reserves explicit academic-email and institution
verification states for a later verified workflow.

## Local demo mode

External services require user-owned credentials. When they are absent in local
development, pages use representative campus data and auth routes offer a demo
entry. Production mutations never trust this fallback.

## Design direction

- Subject: a student’s live campus day, not a generic admin dashboard.
- Palette: Paper `#F5F7FB`, Ink `#13213C`, Campus blue `#2457D6`,
  Saffron `#F5B942`, Mint `#BFE7D5`, Coral `#F26B5B`.
- Type: Sora for restrained headings, Manrope for interface copy, IBM Plex Mono
  for time, room, course code, and other utility data.
- Layout: fixed campus rail, fluid main feed, compact “today” timeline.
- Signature: the vertical “campus route” combines classes, deadlines, and events
  as stops on one day-long line.

The first critique removed decorative gradients and generic metric cards. Color
is reserved for route stops and content categories so structure reflects real
student information.
