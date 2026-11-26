import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine, Bold, Check, ChevronDown, Clock3, FilePlus2, FileText,
  Heading2, Italic, List, ListOrdered, LoaderCircle, Plus, Search, Share2,
  Sparkles, Underline, Upload, Users, X,
} from "lucide-react";
import { toast } from "sonner";
import { markdownToHtml } from "../../../server/documentRules";
import { trpc } from "@/lib/trpc";

type FormatCommand = "bold" | "italic" | "underline" | "insertUnorderedList" | "insertOrderedList";

function plainTextToHtml(text: string) {
  return text.split(/\r?\n/).map(line => line.trim()
    ? `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`
    : "<p><br></p>").join("");
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? "").join("");
}

function relativeDate(date: Date | string) {
  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return "Just now";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Home() {
  const [memberId, setMemberId] = useState("aadi");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [bodyDraft, setBodyDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [recipientId, setRecipientId] = useState("priya");
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const membersQuery = trpc.workspace.members.useQuery();
  const listQuery = trpc.documents.list.useQuery({ memberId }, { retry: 1 });
  const utils = trpc.useUtils();
  const docs = listQuery.data ?? [];
  const active = docs.find(doc => doc.id === selectedId) ?? null;
  const members = membersQuery.data ?? [];
  const currentMember = members.find(member => member.id === memberId);
  const ownedDocs = docs.filter(doc => doc.isOwner);
  const sharedDocs = docs.filter(doc => !doc.isOwner);
  const visibleOwned = useMemo(() => ownedDocs.filter(doc => doc.title.toLowerCase().includes(search.toLowerCase())), [ownedDocs, search]);
  const visibleShared = useMemo(() => sharedDocs.filter(doc => doc.title.toLowerCase().includes(search.toLowerCase())), [sharedDocs, search]);

  useEffect(() => {
    if (docs.length && !docs.some(doc => doc.id === selectedId)) setSelectedId(docs[0].id);
    if (!docs.length && selectedId) setSelectedId(null);
  }, [docs, selectedId]);

  useEffect(() => {
    setTitleDraft(active?.title ?? "");
    setBodyDraft(active?.content ?? "");
    setDirty(false);
    if (editorRef.current) editorRef.current.innerHTML = active?.content ?? "";
    if (titleRef.current) {
      titleRef.current.style.height = "auto";
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
  }, [active?.id]);

  const updateMutation = trpc.documents.update.useMutation();
  const createMutation = trpc.documents.create.useMutation();
  const shareMutation = trpc.documents.share.useMutation();

  const save = async (quiet = false) => {
    if (!active || !dirty) return true;
    try {
      await updateMutation.mutateAsync({ memberId, documentId: active.id, ...(active.isOwner ? { title: titleDraft } : {}), content: bodyDraft });
      setDirty(false);
      await utils.documents.list.invalidate({ memberId });
      if (!quiet) toast.success("All changes saved");
      return true;
    } catch (error) {
      if (!quiet) toast.error(error instanceof Error ? error.message : "Could not save your changes");
      return false;
    }
  };

  useEffect(() => {
    if (!dirty || !active) return;
    const timeout = window.setTimeout(() => { void save(true); }, 900);
    return () => window.clearTimeout(timeout);
  }, [dirty, titleDraft, bodyDraft, active?.id, memberId]);

  async function switchDocument(nextId: string) {
    if (nextId === selectedId) return;
    const saved = await save(true);
    if (saved) setSelectedId(nextId);
  }

  async function createNew(title = "Untitled document", content?: string) {
    try {
      const result = await createMutation.mutateAsync({ memberId, title });
      if (content !== undefined) {
        await updateMutation.mutateAsync({ memberId, documentId: result.id, content });
      }
      await utils.documents.list.invalidate({ memberId });
      setSelectedId(result.id);
      setDirty(false);
      toast.success(content === undefined ? "New document created" : "File imported as a new document");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create this document");
    }
  }

  async function handleFile(file?: File) {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !["txt", "md"].includes(extension)) {
      toast.error("Choose a .txt or .md file. Those are the supported import formats.");
      return;
    }
    if (file.size > 1_000_000) {
      toast.error("Files must be smaller than 1 MB.");
      return;
    }
    setImporting(true);
    try {
      const source = await file.text();
      const html = extension === "md" ? markdownToHtml(source) : plainTextToHtml(source);
      const title = file.name.replace(/\.(txt|md)$/i, "").slice(0, 120) || "Imported document";
      await createNew(title, html);
    } catch {
      toast.error("That file could not be read. Try a plain-text .txt or Markdown .md file.");
    } finally {
      setImporting(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function grantAccess() {
    if (!active) return;
    try {
      await shareMutation.mutateAsync({ memberId, documentId: active.id, recipientId });
      await utils.documents.list.invalidate({ memberId });
      toast.success("Access granted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not share this document");
    }
  }

  function applyFormat(command: FormatCommand | "formatBlock", value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setBodyDraft(editorRef.current.innerHTML);
      setDirty(true);
    }
  }

  const shareChoices = members.filter(member => member.id !== memberId);
  const visibleError = listQuery.error?.message;

  useEffect(() => {
    if (recipientId === memberId) setRecipientId(shareChoices[0]?.id ?? "");
  }, [memberId, members]);

  return (
    <main className="workspace-shell">
      <aside className="side-rail" aria-label="Workspace navigation">
        <div className="brand-lockup"><div className="brand-mark"><FileText size={18} strokeWidth={2.1} /></div><span>docnest</span></div>
        <div className="rail-label">WORKSPACE</div>
        <button className="rail-link active"><FileText size={17} /><span>Documents</span><span className="rail-count">{docs.length}</span></button>
        <div className="rail-footer">
          <div className="demo-caption"><span className="status-dot" /> DEMO IDENTITY</div>
          <label className="member-picker-label" htmlFor="member-picker">Viewing as</label>
          <div className="member-picker-wrap">
            <div className="member-avatar">{initials(currentMember?.name ?? "Aadi")}</div>
            <select id="member-picker" value={memberId} onChange={async event => { const nextMember = event.target.value; if (await save(true)) { setMemberId(nextMember); setSelectedId(null); setDirty(false); } }} aria-label="Switch demo teammate">
              {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
            </select>
            <ChevronDown size={14} className="picker-chevron" />
          </div>
          <p className="demo-note">Mock accounts for testing sharing. Not real sign-in.</p>
        </div>
      </aside>

      <section className="library-panel" aria-label="Document library">
        <div className="library-topline"><div><span className="eyebrow">YOUR SPACE</span><h1>Documents</h1></div><button className="icon-button new-compact" onClick={() => void createNew()} aria-label="Create a document"><Plus size={18} /></button></div>
        <p className="library-subtitle">A thoughtful home for the work in progress.</p>
        <div className="library-actions">
          <button className="primary-button create-button" onClick={() => void createNew()} disabled={createMutation.isPending}><Plus size={16} /> New document</button>
          <button className="import-button" onClick={() => fileInput.current?.click()} disabled={importing}><Upload size={15} /> Import .txt or .md</button>
          <input ref={fileInput} className="visually-hidden" type="file" accept=".txt,.md,text/plain,text/markdown" onChange={event => void handleFile(event.target.files?.[0])} />
        </div>
        <label className="search-box"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Find a document" aria-label="Search documents" />{search && <button className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><X size={13} /></button>}</label>
        {visibleError ? <div className="error-panel"><strong>Workspace couldn’t load</strong><p>{visibleError}</p><button className="text-action" onClick={() => void listQuery.refetch()}>Try again</button></div> : listQuery.isLoading ? <div className="loading-list"><LoaderCircle className="spin" size={18} /> Loading your workspace</div> : <div className="document-groups">
          <div className="group-heading"><span>MY DOCUMENTS</span><span>{ownedDocs.length}</span></div>
          {visibleOwned.length ? visibleOwned.map(doc => <button key={doc.id} className={`document-row ${doc.id === selectedId ? "selected" : ""}`} onClick={() => void switchDocument(doc.id)}>
            <span className="doc-row-icon owner-icon"><FileText size={16} /></span><span className="doc-row-copy"><strong>{doc.title}</strong><small>Edited {relativeDate(doc.updatedAt)}</small></span>
          </button>) : <p className="empty-group">{search ? "No matching documents" : "Your drafts will appear here."}</p>}
          <div className="group-heading shared-heading"><span>SHARED WITH ME</span><span>{sharedDocs.length}</span></div>
          {visibleShared.length ? visibleShared.map(doc => <button key={doc.id} className={`document-row ${doc.id === selectedId ? "selected" : ""}`} onClick={() => void switchDocument(doc.id)}>
            <span className="doc-row-icon shared-icon"><Users size={15} /></span><span className="doc-row-copy"><strong>{doc.title}</strong><small>From {doc.ownerName} · {relativeDate(doc.updatedAt)}</small></span>
          </button>) : <p className="empty-group">{search ? "No matching documents" : "Shared drafts land here."}</p>}
        </div>}
        <div className="library-footnote"><Sparkles size={14} /><span>Make space for good work.</span></div>
      </section>

      <section className="editor-panel" aria-label="Document editor">
        {active ? <>
          <header className="editor-header">
            <div className="breadcrumb"><span>Documents</span><span className="crumb-divider">/</span><span className="crumb-current">{active.isOwner ? "My documents" : "Shared with me"}</span></div>
            <div className="editor-header-actions">
              <div className={`save-indicator ${dirty || updateMutation.isPending ? "saving" : "saved"}`} aria-live="polite">{dirty || updateMutation.isPending ? <><LoaderCircle size={14} className="spin" /> Saving…</> : <><Check size={14} /> Saved</>}</div>
              {active.isOwner && <button className="share-button" onClick={() => setShareOpen(true)}><Share2 size={15} /><span>Share</span></button>}
              <div className="header-avatar" title={currentMember?.name}>{initials(currentMember?.name ?? "Aadi")}</div>
            </div>
          </header>
          <div className="editor-scroll-area">
            <div className="paper-column">
              <div className="document-meta"><span className={`doc-label ${active.isOwner ? "label-owner" : "label-shared"}`}>{active.isOwner ? "YOUR DOCUMENT" : `SHARED BY ${active.ownerName.toUpperCase()}`}</span>{!active.isOwner && <span className="permission-note">You can edit this draft</span>}</div>
              <textarea ref={titleRef} className="document-title" rows={1} value={titleDraft} onChange={event => { event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; setTitleDraft(event.target.value); setDirty(true); }} readOnly={!active.isOwner} aria-label="Document title" maxLength={120} />
              <div className="document-info"><Clock3 size={13} /><span>Edited {relativeDate(active.updatedAt)}</span><span className="info-dot">·</span><span>{active.ownerName}</span></div>
              <div className="format-toolbar" role="toolbar" aria-label="Text formatting">
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("bold")} title="Bold" aria-label="Bold"><Bold size={16} /></button>
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("italic")} title="Italic" aria-label="Italic"><Italic size={16} /></button>
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("underline")} title="Underline" aria-label="Underline"><Underline size={16} /></button>
                <span className="toolbar-divider" />
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("formatBlock", "<h2>")} title="Heading" aria-label="Heading"><Heading2 size={17} /></button>
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("formatBlock", "<p>")} title="Body text" aria-label="Body text"><span className="body-text-icon">T</span></button>
                <span className="toolbar-divider" />
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("insertUnorderedList")} title="Bulleted list" aria-label="Bulleted list"><List size={17} /></button>
                <button onMouseDown={event => event.preventDefault()} onClick={() => applyFormat("insertOrderedList")} title="Numbered list" aria-label="Numbered list"><ListOrdered size={17} /></button>
                <span className="toolbar-hint">SELECT TEXT TO FORMAT</span>
              </div>
              <div className="editor-body" ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label="Document content" aria-multiline="true" spellCheck onInput={event => { setBodyDraft(event.currentTarget.innerHTML); setDirty(true); }} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); void save(); } }} />
              <div className="editor-endnote"><span className="endnote-rule" /><span>That’s all for now. Keep going when you’re ready.</span><span className="endnote-rule" /></div>
              <button className="manual-save" onClick={() => void save()} disabled={!dirty || updateMutation.isPending}><ArrowDownToLine size={14} /> Save now <span>⌘ S</span></button>
            </div>
          </div>
        </> : <>
          <header className="editor-header"><div className="breadcrumb"><span>Documents</span></div><div className="editor-header-actions"><div className="save-indicator saved"><Check size={14} /> Workspace ready</div><div className="header-avatar">{initials(currentMember?.name ?? "Aadi")}</div></div></header>
          <div className="welcome-empty"><div className="empty-mark"><FilePlus2 size={25} /></div><span className="eyebrow">A CLEAR PAGE</span><h2>Start with a thought.</h2><p>Create a new document, or import a plain-text file to bring a draft into your workspace.</p><button className="primary-button" onClick={() => void createNew()}><Plus size={16} /> Create a document</button><button className="empty-import" onClick={() => fileInput.current?.click()}><Upload size={15} /> Import .txt or .md</button></div>
        </>}
      </section>

      {shareOpen && active && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShareOpen(false); }}>
        <section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
          <header className="modal-header"><div><span className="eyebrow">COLLABORATION</span><h2 id="share-title">Share this document</h2></div><button className="icon-button" onClick={() => setShareOpen(false)} aria-label="Close sharing dialog"><X size={18} /></button></header>
          <p className="modal-document-title"><FileText size={15} /> {active.title}</p>
          <label className="field-label" htmlFor="recipient">Give access to</label>
          <div className="share-form"><select id="recipient" value={recipientId} onChange={event => setRecipientId(event.target.value)}>{shareChoices.map(member => <option key={member.id} value={member.id}>{member.name} · {member.email}</option>)}</select><button className="primary-button" onClick={() => void grantAccess()} disabled={shareMutation.isPending || !recipientId}>{shareMutation.isPending ? <LoaderCircle size={15} className="spin" /> : <Share2 size={15} />} Share</button></div>
          <div className="access-list"><div className="access-list-heading">PEOPLE WITH ACCESS</div><div className="access-person"><span className="person-avatar owner-avatar">{initials(active.ownerName)}</span><span><strong>{active.ownerName}</strong><small>Owner · full access</small></span><span className="access-tag">Owner</span></div>{(active.sharedWith ?? []).map(id => { const person = members.find(member => member.id === id); if (!person) return null; return <div className="access-person" key={id}><span className="person-avatar">{initials(person.name)}</span><span><strong>{person.name}</strong><small>{person.email}</small></span><span className="access-tag access-editor">Editor</span></div>; })}</div>
          <p className="demo-disclaimer">Demo sharing: access is scoped to these seeded identities. This is not production authentication.</p>
        </section>
      </div>}
    </main>
  );
}
