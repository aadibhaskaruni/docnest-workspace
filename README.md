# Docnest — Shared Workspace

Docnest is a compact document workspace built for the Ajaia AI-Native Full Stack Developer assessment. It focuses on an end-to-end slice: create and rename drafts, rich-text edit with autosave, import `.txt`/`.md`, and share documents between clearly labeled seeded demo identities.

## Run locally

Requirements: Node.js 20+ and pnpm 10.18.0. The app uses the project’s managed MySQL database when running on Manus. For independent local execution, create a MySQL database, configure `DATABASE_URL` in the local environment (keep secrets out of source control), then run:

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Open `http://localhost:3000`. To verify the code, run `pnpm check`, `pnpm test`, and `pnpm build`. Database migration files are committed under `drizzle/`. On a fresh independent MySQL database, use the full migration set in order; the starter’s initial users migration is also included.

## Review the product

The workspace starts with the **Aadi Bhaskaruni** demo identity. Switch the “Viewing as” selector in the left rail to inspect another seeded identity. Aadi owns the sample welcome draft, which is pre-shared with Priya; it appears under **Shared with me** when viewing as Priya. Create a draft, make an edit, and wait for the Saved indicator. Switch back to Aadi, use **Share**, and grant Marcus access; switch to Marcus to see the shared draft.

The seeded demo identities are Aadi Bhaskaruni (`aadi@example.test`), Priya Sharma (`priya@example.test`), and Marcus Lee (`marcus@example.test`). These are mock identities for assessment review and are not real authentication or private accounts. The API checks owner/share access against the selected seeded identity, but the identity selector is intentionally not an authentication boundary for production use.

## Editing and import

The editor supports bold, italic, underline, headings, bulleted lists, and numbered lists. Changes autosave after a short pause; **Save now** and `Ctrl/Cmd+S` are also available. The upload flow imports plain-text `.txt` and Markdown `.md` files smaller than 1 MB as editable documents. Other types are rejected with a clear message. DOCX, PDF, binary attachments, and arbitrary file storage are intentionally out of scope.

## Architecture

React + TypeScript provides the workspace, rich-text editor surface, and account switcher. Express and typed tRPC procedures expose document operations. Drizzle maps the `workspace_members`, `documents`, and `document_shares` MySQL tables. HTML is stored in `LONGTEXT` so supported formatting survives reopening; incoming content is size-checked and restricted to a small set of editor tags. API operations check access: owners can rename and share; owners and recipients can edit content. See [ARCHITECTURE.md](ARCHITECTURE.md) for tradeoffs.

## AI workflow and quality checks

See [AI_WORKFLOW.md](AI_WORKFLOW.md) for tools, iteration choices, and verification. Automated coverage lives in `server/documentRules.test.ts` and covers authorization, validation, sanitization, and Markdown import behavior.

## Vercel setup

`index.ts` is the Vercel Express entrypoint; it serves the built SPA and the same health, OAuth, and tRPC routes as the local server. `vercel.json` packages `dist/public` with the function. Use Node 20+, `pnpm install --frozen-lockfile`, and `pnpm build`. The runtime requires an encrypted `DATABASE_URL` pointing to a MySQL service reachable from Vercel, with this project’s schema migrations already applied. Do not commit credentials. The demo identity switcher is for assessment review, not for sensitive documents or production authentication.

Source repository: [github.com/aadibhaskaruni/docnest-workspace](https://github.com/aadibhaskaruni/docnest-workspace) (private).

## Deployment and submission

Live product: **[add confirmed published URL]**

The submitted Drive folder should include this source tree, this README, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md`, and `WALKTHROUGH_VIDEO.txt`. Replace the deployment/video placeholders with confirmed public links before uploading the folder. A public Google Drive folder link is supplied through the assessment portal.
