import { describe, expect, it } from "vitest";
import { canEditDocument, canManageDocument, canReadDocument, markdownToHtml, normalizeDocumentTitle, sanitizeDocumentHtml } from "./documentRules";

describe("document access rules", () => {
  it("allows owners and explicitly shared members to read and edit", () => {
    expect(canReadDocument({ ownerId: "aadi", viewerId: "aadi", isSharedWithViewer: false })).toBe(true);
    expect(canEditDocument({ ownerId: "aadi", viewerId: "priya", isSharedWithViewer: true })).toBe(true);
  });

  it("does not expose unshared drafts and reserves management for the owner", () => {
    const unshared = { ownerId: "aadi", viewerId: "marcus", isSharedWithViewer: false };
    expect(canReadDocument(unshared)).toBe(false);
    expect(canEditDocument(unshared)).toBe(false);
    expect(canManageDocument({ ...unshared, viewerId: "priya", isSharedWithViewer: true })).toBe(false);
  });
});

describe("document input handling", () => {
  it("trims titles and rejects empty or overlong names", () => {
    expect(normalizeDocumentTitle("  Team notes  ")).toBe("Team notes");
    expect(() => normalizeDocumentTitle("  ")).toThrow(/title/i);
    expect(() => normalizeDocumentTitle("x".repeat(121))).toThrow(/120/);
  });

  it("removes unsafe HTML while preserving supported formatting structure", () => {
    expect(sanitizeDocumentHtml('<h2 onclick="bad()">Plan</h2><script>alert(1)</script><p><strong>Next</strong></p>'))
      .toBe("<h2>Plan</h2><p><strong>Next</strong></p>");
  });

  it("imports Markdown headings, emphasis, and lists as editable HTML", () => {
    expect(markdownToHtml("# Notes\n\nA **clear** draft.\n- One\n- Two"))
      .toBe("<h1>Notes</h1><p>A <strong>clear</strong> draft.</p><ul><li>One</li><li>Two</li></ul>");
    expect(markdownToHtml("<script>bad()</script>")).toBe("<p>&lt;script&gt;bad()&lt;/script&gt;</p>");
  });
});
