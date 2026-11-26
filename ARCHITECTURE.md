# Architecture note

## Chosen product slice

Docnest treats a document as a durable HTML draft with a named owner and zero or more explicit editor grants. The main loop is create or import → edit and format → save → reopen → grant access → switch demo identity and verify the shared view. The interface separates owned and shared drafts and labels the current mock identity so reviewers can observe the intended access behavior without setup friction.

## System shape

The browser client is React + TypeScript. The single workspace screen owns the document list, active editor, debounced persistence, `.txt`/`.md` import, and share dialog. The server is Express with typed tRPC procedures, input schemas, and a small persistence layer. Drizzle stores seeded identities in `workspace_members`, document titles/HTML and owner IDs in `documents`, and recipient grants in `document_shares`. The MySQL tables are linked with foreign keys; recipient grants have a composite key to make repeated share actions idempotent.

The server seeds three demo identities and one example draft on first use without overwriting existing content. Listing is scoped to the selected seeded identity. Read/edit operations require ownership or a grant; rename and share operations require ownership. Formatting is stored as sanitized, allowlisted HTML. Markdown import recognizes common headings, paragraphs, emphasis, and ordered/unordered lists; text import escapes markup and stores paragraphs.

## Priorities and tradeoffs

The timebox favors a reliable core over parity with a large editor product. The implementation uses the existing project stack, no new paid service, and the managed MySQL database for persistence. Share access is reviewable immediately because the sample is pre-shared with Priya; reviewers can also grant access to Marcus.

The account switcher is **mock authentication**, not real identity verification. It demonstrates owner-versus-recipient logic for seeded accounts but is not safe as a production security boundary. The editor is single-writer-at-a-time: there are no presence indicators, merge/conflict resolution, comments, history, offline sync, role levels, or real-time collaboration. Import is limited to `.txt`/`.md` under 1 MB; DOCX conversion and file attachments are omitted. Formatting and line structure persist, but this is not a complete document model or a Google Docs-compatible file format.

With another 2–4 hours, the next steps would be: replace demo identity selection with real authentication and server-derived identity; add a concurrency/version token to prevent silent overwrites; improve import/export and accessibility keyboard flows; then add a small collaboration signal only after conflict behavior is addressed.
