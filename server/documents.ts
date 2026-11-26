import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "./db";
import { documentShares, documents, workspaceMembers } from "../drizzle/schema";
import { canManageDocument, canReadDocument, normalizeDocumentTitle, sanitizeDocumentHtml } from "./documentRules";

export const DEMO_MEMBERS = [
  { id: "aadi", name: "Aadi Bhaskaruni", email: "aadi@example.test" },
  { id: "priya", name: "Priya Sharma", email: "priya@example.test" },
  { id: "marcus", name: "Marcus Lee", email: "marcus@example.test" },
] as const;

export type DemoMemberId = typeof DEMO_MEMBERS[number]["id"];
const welcomeDocument = {
  id: "docnest-welcome-v1",
  title: "A calmer place for shared drafts",
  content: "<h1>Make room for the work.</h1><p>Docnest keeps shared drafts focused and easy to find. This sample is owned by Aadi and shared with Priya so you can try both sides of the handoff.</p><h2>Try the workspace</h2><ul><li>Switch to Priya in the left rail to find this under Shared with me.</li><li>Open the share button as Aadi to add another teammate.</li><li>Make a small edit and watch the save state settle.</li></ul><p><em>Formatting, ownership, and access are saved together.</em></p>",
  ownerId: "aadi",
};

export async function requireDemoMember(memberId: string) {
  const member = DEMO_MEMBERS.find(candidate => candidate.id === memberId);
  if (!member) throw new Error("Choose one of the available demo teammates.");
  const db = await getDb();
  if (!db) throw new Error("The document database is unavailable. Please retry in a moment.");
  return member;
}

export async function ensureDemoData() {
  const db = await getDb();
  if (!db) throw new Error("The document database is unavailable. Please retry in a moment.");
  for (const member of DEMO_MEMBERS) {
    await db.insert(workspaceMembers).values(member).onDuplicateKeyUpdate({ set: { name: member.name, email: member.email } });
  }
  const existing = await db.select({ id: documents.id }).from(documents).where(eq(documents.id, welcomeDocument.id)).limit(1);
  if (!existing.length) {
    await db.insert(documents).values(welcomeDocument);
    await db.insert(documentShares).values({ documentId: welcomeDocument.id, memberId: "priya" }).onDuplicateKeyUpdate({ set: { memberId: "priya" } });
  }
  return db;
}

export async function listDocuments(memberId: string) {
  await requireDemoMember(memberId);
  const db = await ensureDemoData();
  const owned = await db.select().from(documents).where(eq(documents.ownerId, memberId)).orderBy(desc(documents.updatedAt));
  const grants = await db.select().from(documentShares).where(eq(documentShares.memberId, memberId));
  const sharedIds = grants.map(grant => grant.documentId);
  const shared = sharedIds.length
    ? await db.select().from(documents).where(and(inArray(documents.id, sharedIds), inArray(documents.ownerId, DEMO_MEMBERS.map(member => member.id)))).orderBy(desc(documents.updatedAt))
    : [];
  const all = [...owned.map(doc => ({ ...doc, isOwner: true })), ...shared.filter(doc => doc.ownerId !== memberId).map(doc => ({ ...doc, isOwner: false }))];
  const memberNames = new Map<string, string>(DEMO_MEMBERS.map(member => [member.id, member.name]));
  const ids = all.map(doc => doc.id);
  const shares = ids.length ? await db.select().from(documentShares).where(inArray(documentShares.documentId, ids)) : [];
  return all.map(doc => ({
    ...doc,
    ownerName: memberNames.get(doc.ownerId) ?? "Workspace member",
    sharedWith: shares.filter(share => share.documentId === doc.id).map(share => share.memberId),
  }));
}

async function getAuthorizedDocument(documentId: string, memberId: string) {
  await requireDemoMember(memberId);
  const db = await ensureDemoData();
  const [doc] = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);
  if (!doc) throw new Error("This document could not be found.");
  const [grant] = await db.select().from(documentShares).where(and(eq(documentShares.documentId, documentId), eq(documentShares.memberId, memberId))).limit(1);
  if (!canReadDocument({ ownerId: doc.ownerId, viewerId: memberId, isSharedWithViewer: Boolean(grant) })) {
    throw new Error("You do not have access to this document.");
  }
  const shares = await db.select({ memberId: documentShares.memberId }).from(documentShares).where(eq(documentShares.documentId, documentId));
  return { db, doc, sharedWith: shares.map(item => item.memberId) };
}

export async function createDocument(memberId: string, rawTitle: string) {
  await requireDemoMember(memberId);
  const db = await ensureDemoData();
  const id = crypto.randomUUID();
  const title = normalizeDocumentTitle(rawTitle);
  await db.insert(documents).values({ id, title, content: "<p><br></p>", ownerId: memberId });
  return id;
}

export async function updateDocument(input: { documentId: string; memberId: string; title?: string; content?: string }) {
  const { db, doc } = await getAuthorizedDocument(input.documentId, input.memberId);
  const updates: Partial<typeof documents.$inferInsert> = { updatedAt: new Date() };
  if (input.title !== undefined) {
    if (!canManageDocument({ ownerId: doc.ownerId, viewerId: input.memberId, isSharedWithViewer: false })) {
      throw new Error("Only the owner can rename this document.");
    }
    updates.title = normalizeDocumentTitle(input.title);
  }
  if (input.content !== undefined) updates.content = sanitizeDocumentHtml(input.content);
  if (input.title === undefined && input.content === undefined) throw new Error("There is nothing to save.");
  await db.update(documents).set(updates).where(eq(documents.id, input.documentId));
  return { success: true };
}

export async function shareDocument(documentId: string, ownerId: string, recipientId: string) {
  const { db, doc } = await getAuthorizedDocument(documentId, ownerId);
  if (!canManageDocument({ ownerId: doc.ownerId, viewerId: ownerId, isSharedWithViewer: false })) {
    throw new Error("Only the document owner can manage sharing.");
  }
  await requireDemoMember(recipientId);
  if (recipientId === ownerId) throw new Error("Choose a different teammate to share with.");
  await db.insert(documentShares).values({ documentId, memberId: recipientId }).onDuplicateKeyUpdate({ set: { memberId: recipientId } });
  return { success: true };
}
