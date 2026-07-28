# Current feature

## Feature

Real multi-university campus platform

## Status

Production live; 20-user synthetic pilot and release checks passing

## Goals

- Replace production sample content with real user-created campus data.
- Add LinkedIn-backed onboarding without overstating LinkedIn's identity claims.
- Isolate all data and R2 files by the user's selected university.
- Make schedules, events, communities, resources, conversations, moderation,
  privacy export, and deletion usable end to end.

## History

- 2026-07-13: Requirements extracted from the supplied screenshot, course
  resources, DevStash reference app, Udemy syllabus, and linked video segment.
- 2026-07-13: Project scaffold and UI primitives initialized.
- 2026-07-13: Responsive campus experience, LinkedIn authentication, Prisma/Neon
  data layer, R2 uploads, demo interactions, API validation, and tests completed.
- 2026-07-13: Desktop and mobile browser flows verified; production build passed.
- 2026-07-13: Cleared stale Turbopack path cache after the project rename, added
  a fresh-start command, repaired Base UI menu/command contexts, and completed
  full browser/API interaction verification.
- 2026-07-13: Connected posts, likes, replies, bookmarks, RSVPs, memberships,
  profile edits, resource downloads, and demo uploads to validated API routes;
  added durable local demo storage, production Prisma migrations, seed data,
  security headers, rate limiting, file-signature checks, and polished error UI.
- 2026-07-13: Replaced the production demo data path with YÖK Atlas campus
  onboarding, campus-scoped reads and mutations, protected file delivery,
  real creation flows, reply viewing, reporting, policy consent, data export,
  and complete account/file deletion.
- 2026-07-14: Added ownership-aware editing and lifecycle controls for posts,
  replies, resources, events, and communities; real notifications; blocking;
  moderation queue, audit history, suspensions and restoration; legal pages and
  versioned consent; protected R2 delivery; and production-safe account states.
- 2026-07-14: Applied the trust/content migration to Neon, disabled the R2 public
  development URL, removed its obsolete Vercel variables, passed lint,
  TypeScript, 28 unit tests, production builds, dependency audit, desktop and
  mobile browser flows, and deployed a verified Vercel preview candidate.
- 2026-07-14: Replaced instance-local API throttling with an atomic Neon-backed
  limiter across all mutation routes and added a production health endpoint.
- 2026-07-14: Added optional .edu.tr mailbox verification with hashed,
  single-use tokens, Brevo delivery, server-side rollout switch, precise trust
  labels, rate limits, privacy
  disclosure, and a public verification-result flow.
- 2026-07-14: Added a campus cold-start experience that detects empty content
  areas and routes students directly into the existing post, event, community,
  resource, and schedule creation flows without relying on sample data.
- 2026-07-14: Added a campus-isolated student directory, safe public campus
  profiles, department and shared-skill relevance signals, profile discovery
  from search and feed authors, free campus invitations, two-way block privacy,
  and user-profile reporting with constrained moderation actions.
- 2026-07-14: Completed the P2 connection layer with same-campus requests,
  mutual acceptance, cancellation, rejection cooldowns, live notifications,
  connection management, and block-aware relationship cleanup.
- 2026-07-14: Completed the P3 private messaging layer with accepted-connection
  authorization, text conversations, polling-based unread/read state, message
  deletion and reporting, moderation support, privacy export, account deletion,
  and responsive desktop/mobile inboxes without a paid realtime dependency.
- 2026-07-14: Added LOCAL/GLOBAL hybrid content scope, idempotent campus bootstrap
  with transparent editorial starter content and official links, flexible trust
  badges, immutable report evidence, durable account-deletion jobs, safe RSS/ICS
  event ingestion, fingerprint deduplication, and moderator approval APIs.
- 2026-07-16: Added a repeatable, read-only 20-user production pilot covering
  public pages, Neon health, mutation authorization, cron/admin protection,
  multi-campus content and file isolation, connection keys, per-user throttling,
  and event deduplication. The live run passed 100/100 requests with no browser
  console errors.
- 2026-07-16: Added a fully isolated authenticated pilot. It migrates and seeds a
  temporary Neon schema, exercises 20 users across four campuses through 191 real
  HTTP requests, verifies cross-campus boundaries, messaging, immutable report
  evidence and account deletion, then drops the schema. The run also caught and
  fixed stale community/post counters during account deletion.
- 2026-07-17: Expanded verified official campus links from 11 to 20 universities,
  added a moderator-facing official event review queue and admin event-source
  health/creation panel, and connected privacy-friendly Vercel Analytics and
  Speed Insights. Added manifest, sitemap, robots policy and a generated social
  sharing image without exposing authenticated campus routes to crawlers.
- 2026-07-17: Promoted the verified project owner account to ADMIN without
  exposing a public role-elevation endpoint. Centralized live database role
  checks, added same-origin protection to moderation mutations, and rebuilt the
  responsive management page as a campus trust operations center with clear
  queue health, loading, error, desktop and mobile navigation states.
- 2026-07-17: Added an ADMIN-only, platform-wide activity ledger that combines
  real registrations, account-deletion progress, posts, resources, events,
  communities, cancellations and moderation decisions into one chronological
  management feed. System seed content and private-message bodies are excluded.
- 2026-07-17: Added an ADMIN-only, read-only campus feed preview. Administrators
  can select any active university, inspect the same LOCAL plus GLOBAL post mix
  students see, paginate safely, and return to that campus management scope
  without changing their own profile university or creating interactions.
- 2026-07-17: Made the regular campus-feed route role-aware. ADMIN users now see
  the platform-wide university selector and read-only preview directly at
  `/akis`, while students retain their campus-scoped composer and interactions.
  The admin sidebar identity now communicates platform scope instead of implying
  that administrative access is limited to the profile university.
- 2026-07-21: Added a secure ADMIN-only student-experience preview for any active
  university. It uses a short-lived HttpOnly campus selection without changing
  the administrator account or role, renders the complete responsive student
  navigation and campus data, keeps private conversations isolated, and blocks
  every student mutation in both the interface and API authorization layer.
- 2026-07-27: Simplified the all-campus student preview into one searchable
  227-university picker. Management data filters now remain visually separate,
  and administrators can switch the active preview campus from the read-only
  student shell without leaving the page or changing their account role.
- 2026-07-28: Added an AST-based CI contract covering every API mutation's
  authorization and same-origin guard, extracted the existing nonce-based CSP
  into a tested policy builder, and added optional non-blocking critical-error
  webhook alerts with HTTPS validation, redacted payloads, and event cooldowns.
  Lint, TypeScript, 127 tests, and the production build pass.
- 2026-07-28: Hardened production failure paths and interaction consistency:
  account deletion now refreshes counters with bounded set-based SQL, sensitive
  login and academic-email throttles fail closed when the distributed limiter
  is unavailable, blocking removes every loaded post from the author, message
  polling respects readers browsing older messages, orphaned event import runs
  recover automatically, and duplicate mobile navigation was removed. Prisma
  validation, lint, TypeScript, and 133 tests pass.
