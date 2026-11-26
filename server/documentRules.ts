export type DocumentAccess = {
  ownerId: string;
  viewerId: string;
  isSharedWithViewer: boolean;
};

export function canReadDocument(access: DocumentAccess): boolean {
  return access.ownerId === access.viewerId || access.isSharedWithViewer;
}

export function canEditDocument(access: DocumentAccess): boolean {
  return canReadDocument(access);
}

export function canManageDocument(access: DocumentAccess): boolean {
  return access.ownerId === access.viewerId;
}

export function normalizeDocumentTitle(value: string): string {
  const title = value.trim();
  if (!title) throw new Error("Give this document a title.");
  if (title.length > 120) throw new Error("Titles must be 120 characters or fewer.");
  return title;
}

/** Keep editor markup deliberately small; content is stored as HTML for rich-text round trips. */
export function sanitizeDocumentHtml(value: string): string {
  if (value.length > 1_500_000) throw new Error("Document content must be under 1.5 MB.");
  const withoutActiveContent = value
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*\/?>/gi, "");
  const allowed = new Set(["p", "div", "br", "b", "strong", "i", "em", "u", "h1", "h2", "h3", "ul", "ol", "li", "blockquote"]);
  return withoutActiveContent.replace(/<\/?([a-z][\w:-]*)\b[^>]*>/gi, (tag, rawName: string) => {
    const name = rawName.toLowerCase();
    if (!allowed.has(name)) return "";
    const closing = /^<\//.test(tag);
    return name === "br" ? "<br>" : closing ? `</${name}>` : `<${name}>`;
  });
}

export function markdownToHtml(markdown: string): string {
  const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (line: string) => escapeHtml(line)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "$1");
  const output: string[] = [];
  let listType: "ul" | "ol" | null = null;
  const closeList = () => { if (listType) output.push(`</${listType}>`); listType = null; };
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (heading) {
      closeList();
      const level = heading[1].length;
      output.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (bullet || numbered) {
      const nextType = bullet ? "ul" : "ol";
      if (listType !== nextType) { closeList(); output.push(`<${nextType}>`); listType = nextType; }
      output.push(`<li>${inline((bullet ?? numbered)![1])}</li>`);
    } else {
      closeList();
      if (line.trim()) output.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return output.join("");
}
