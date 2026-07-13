<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Kampüsüm project rules

- Read `context/project-overview.md`, `context/coding-standards.md`, and
  `context/current-feature.md` before changing product code.
- Use Server Components by default and keep client boundaries close to the
  interactive control.
- Validate every API input with Zod and repeat authorization checks next to
  database writes.
- Use Prisma migrations for schema changes. Never use `prisma db push`.
- Keep the application usable in local demo mode when external credentials are
  absent, without weakening production authorization.
- Do not commit or push unless the user explicitly asks.
