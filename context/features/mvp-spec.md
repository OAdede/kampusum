# MVP feature specification

## Routes

- `/`: public product introduction and LinkedIn/demo entry.
- `/giris`: focused sign-in screen.
- `/dashboard`: personalized campus overview.
- `/akis`: announcements and student updates.
- `/etkinlikler`: upcoming campus events and RSVP controls.
- `/topluluklar`: communities and membership controls.
- `/kaynaklar`: searchable course resources, bookmarks, and upload dialog.
- `/profil`: student identity, completion state, skills, and activity.
- `/ogrenciler`: campus-isolated student discovery and safe profiles.
- `/baglantilar`: incoming, outgoing, and accepted campus connections.
- `/mesajlar`: private conversations with accepted connections.
- `/yonetim/moderasyon`: campus-scoped reports and account safety actions.

## Auth

- Provider: LinkedIn OIDC via Auth.js.
- Callback: `/api/auth/callback/linkedin`.
- Persist OAuth users/accounts to Neon through the Prisma adapter when a database
  is configured.
- Use JWT sessions and expose only user id, name, email, and image to the client.

## Resources and R2

- Accept PDF, DOCX, PPTX, TXT, Markdown, PNG, JPG, and WebP.
- Maximum size: 10 MB.
- Validate size, extension, and MIME type before upload.
- Namespace keys by user id and use randomized names.
- Never expose R2 credentials to client code.

## Acceptance criteria

- Every route renders on desktop and mobile.
- Navigation and command search work.
- Save, RSVP, join, like, and upload interactions provide immediate feedback.
- Missing external credentials do not break the local build.
- API mutations reject unauthenticated production requests.
- Unit tests, lint, typecheck, and production build pass.
- Connection requests require same-campus users and mutual acceptance before
  messaging is available.
- Private messages are visible only to the two active connection participants;
  deleting a connection or blocking a user removes their shared conversation.
- Messages can be deleted by their sender and privately reported for campus
  moderation.
