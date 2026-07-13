# Coding standards

- Strict TypeScript; no `any`.
- Server Components are the default. Add `use client` only for state, events,
  hooks, or browser APIs.
- Keep server-only modules marked with `import "server-only"`.
- Validate route handler payloads with Zod.
- Verify authentication next to every protected read or write. UI hiding is not
  authorization.
- Initialize Prisma and R2 clients lazily so builds do not require runtime keys.
- Use Prisma migrations; never use `prisma db push`.
- Use Tailwind CSS v4 CSS configuration. Do not add a Tailwind config file.
- Keep Turkish interface copy direct, consistent, and action-oriented.
- Provide visible focus, mobile layouts, and reduced-motion support.
- Run test, lint, typecheck, and production build before handoff.
