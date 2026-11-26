# AI-native workflow note

## Tools used

I used Manus’s AI coding assistant inside the assessment work session. It helped inspect the provided brief and starter repository, decompose the requested features, draft an implementation plan, generate the first implementation pass, and iterate on diagnostics and tests. The application itself does not call a generative AI service.

## Where AI materially helped

AI sped up cross-cutting setup: mapping the existing React/Express/tRPC/Drizzle stack, structuring the feature scope, writing typed API and persistence code, creating a cohesive editor/library interface, and drafting the reviewer documentation. It also helped identify the need for HTML sanitization, an explicit mock-identity boundary, and tests around share authorization instead of treating a successful build as proof of correct access behavior.

## What I changed or rejected

I kept the scope intentionally narrow instead of attempting real-time multi-user editing, full account authentication, DOCX conversion, comments, or version history. During iteration, I corrected the initial schema proposal to preserve the starter’s existing users table rather than unintentionally changing its primary key. I also adjusted document content storage to MySQL `LONGTEXT`, fixed Markdown escaping, and ensured shared users can edit content without sending an owner-only title update. These are examples of reviewing AI-generated code against repository types, data semantics, and the stated product boundary rather than accepting the first output.

## Verification

Verification combines TypeScript diagnostics and `pnpm check`, automated unit tests for owner/shared/unshared access, title validation, safe markup handling, and Markdown conversion, plus `pnpm build`. The UI exposes save state and supported import types. The deployment and database-backed flows must be smoke-tested in the published app before calling them complete; the mock account switcher is explicitly documented as unsuitable for production authentication. Any final verification results should be updated here after the project checks and publication complete.
