# Docnest implementation plan

## Product slice and implementation approach

Docnest is a focused, reviewer-friendly document workspace rather than a Google Docs clone. The primary path is: choose a seeded demo identity, create or import a document, edit and format it in a simple browser editor, rename/save/reopen it, then grant another seeded user access and switch identities to verify that it appears under Shared with me. Use the starter's React + TypeScript frontend, Express/tRPC API, Drizzle ORM, and managed MySQL database. All persisted content is HTML from the rich-text editor; importing `.txt` and `.md` creates a new editable document. Seeded demo users provide an explicit mock-auth boundary and are labeled as such, rather than implying real account security. The server enforces owner-or-share access for document reads and edits and owner-only rename/share operations using the selected mock identity.

The frontend has a compact dark left rail, a document list, and a calm paper-like editor surface with a formatting toolbar and explicit save status. Autosave is debounced and a manual save affordance remains visible. Sharing is a focused dialog with seeded recipients. File import accepts plain text and Markdown only and rejects unsupported files with a useful message. Keep formatting structure in stored HTML. Automated tests cover validation and document authorization rules; local setup and a deployment that reviewers can open are documented.

## Prioritization and tradeoffs

Prioritize end-to-end create/edit/save/reopen, access-aware sharing, durable persistence, text/Markdown import, review usability, one meaningful test, and the required written deliverables. Deprioritize real authentication, simultaneous editing, comments, version history, binary attachments, and DOCX import; disclose these cuts and give realistic next steps. Avoid adding paid dependencies or services. The database is managed MySQL and the same database is used by preview and published instances, so changes will be additive and demo content will be created through the app rather than destructive schema operations.

## Project structure

- `client/src/pages/Home.tsx`: workspace, identity switcher, list, document editor, import and share flows.
- `client/src/index.css`: application shell, responsive layout, editor typography and state styling.
- `client/src/lib/trpc.ts`: existing typed API client.
- `server/routers.ts`: typed API contracts, input validation, and access checks.
- `server/documents.ts`: persistence/query helpers and document authorization logic.
- `drizzle/schema.ts` and `drizzle/migrations/`: users, documents, seeded demo users and sharing grants.
- `tests/`: meaningful automated coverage of validation/access rules.
- `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md`, `WALKTHROUGH_VIDEO.txt`: reviewer setup, decisions, AI usage, inventory, and video link placeholder.
- `public/manus-routes.json`: declared app page routes.

## Design direction

Three tail-sampled style candidates: Editorial studio **0.07**, quiet ink-and-paper **0.04**, and warm utility console **0.08**. Choose **quiet ink-and-paper**, a low-noise document workspace that puts the draft first.

- **Design Movement:** Contemporary editorial software, borrowing the restrained hierarchy of a well-designed writing desk rather than a generic admin dashboard.
- **Core Principles:** Writing surface first; navigation stays legible but secondary; feedback is immediate and calm; every collaboration state is explicit.
- **Color Philosophy:** Deep ink for the navigation rail, soft warm paper for the editor, muted blue-green as the ownable action color, and pale gray dividers; color indicates state rather than decoration.
- **Layout Paradigm:** A fixed narrow navigation rail beside a scrollable document library and a broad writing canvas; on small screens, the library becomes a compact top strip and editor remains usable.
- **Signature Elements:** A small folded-page mark; subtle ruled separators in the library; a mint-tinted saved/shared status chip.
- **Interaction Philosophy:** Direct manipulation with visible save state, forgiving auto-save, clear focus rings, and dialogs only for deliberate actions like sharing.
- **Animation:** Minimal 140–180 ms fades/slides for dialogs and state chips; no looping motion; respect reduced motion.
- **Typography System:** System sans for navigation and controls; Georgia-style serif document title and editable canvas for a clear writing voice; compact labels use medium-weight small caps.
- **Brand Essence:** “A calmer place for shared drafts”; focused, trustworthy, practical.
- **Brand Voice:** Short and reassuring. Examples: “Your changes are saved.” “Invite a teammate to this draft.”
- **Wordmark & Logo:** A custom folded-corner document glyph paired with the lowercase Docnest wordmark.
- **Signature Brand Color:** Muted deep teal, used only for primary actions, selection, and collaborative cues.

## Dependencies and delivery constraints

Reuse installed dependencies; do not add an editor package unless a concrete blocker appears. Use platform-managed server/database, project diagnostics (TypeScript is already registered), the configured port 3000, and the existing `/api/health` check. After the app is meaningful, declare the server through `runtime/dev-commands`, inspect readiness with HTTP, apply an additive Drizzle migration, run typechecking/tests/build, then commit and push to the canonical project remote so the change is checkpointed. Publication is a separate step; do not enable auto-publish. Provide the confirmed public URL only after publication succeeds.
