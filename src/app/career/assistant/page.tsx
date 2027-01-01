"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Download, FileText, Paperclip, Search, Send, UserRound, X } from "lucide-react";

type Message = { role: "user" | "model"; text: string; sources?: { title: string; uri: string }[] };
type Attachment = { name: string; text?: string; mime?: string; data?: string; size: number };

const suggestions = [
  "My CV is getting cooked. Help me fix it.",
  "I have an interview. Help me not fumble it.",
  "Explain this code like I am new to it.",
  "Help me figure out my next career move.",
  "Write a message to a recruiter that sounds human."
];

const allowedText = /\.(txt|md|csv)$/i;
const allowedInline = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

function downloadDocument(text: string, filename: string, format: "doc" | "txt") {
  const safeName = filename.replace(/[^a-z0-9-_]/gi, "-").slice(0, 48) || "workly-document";
  const content = format === "doc"
    ? `<!doctype html><html><head><meta charset="utf-8"><title>${safeName}</title><style>body{font-family:Arial,sans-serif;font-size:11pt;line-height:1.55;color:#202124;max-width:800px;margin:40px auto;white-space:pre-wrap}</style></head><body>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</body></html>`
    : text;
  const blob = new Blob([content], { type: format === "doc" ? "application/msword;charset=utf-8" : "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName}.${format}`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read that file."));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

export default function CareerAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "model", text: "Yo. What are we sorting today? CVs, interviews, code, career plans or random questions. Bring the chaos." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [assistantMode, setAssistantMode] = useState("automatic");
  const [specialist, setSpecialist] = useState("general");
  const [search, setSearch] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function addFiles(fileList?: FileList | null) {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList);
    const next = [...attachments];
    for (const file of incoming) {
      if (next.length >= 6) {
        setError("You can attach up to six files at a time.");
        break;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(file.name + " is larger than 5 MB.");
        continue;
      }
      try {
        if (allowedText.test(file.name)) {
          const text = await file.text();
          if (!text.trim()) throw new Error(file.name + " appears to be empty.");
          next.push({ name: file.name, text: text.slice(0, 60000), size: file.size });
        } else if (allowedInline.has(file.type)) {
          const dataUrl = await readAsDataUrl(file);
          const data = dataUrl.split(",")[1];
          if (!data) throw new Error("Could not read " + file.name + ".");
          next.push({ name: file.name, mime: file.type, data, size: file.size });
        } else {
          setError(file.name + " is not supported. Use TXT, Markdown, CSV, PDF, JPG, PNG or WEBP.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read " + file.name + ".");
      }
    }
    setAttachments(next);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? input).trim();
    if ((!text && !attachments.length) || loading) return;
    const currentAttachments = attachments;
    const visibleText = text || "Please review the attached file(s).";
    const nextMessages: Message[] = [...messages, {
      role: "user",
      text: currentAttachments.length ? visibleText + "\n\nAttached: " + currentAttachments.map((file) => file.name).join(", ") : visibleText
    }];
    setMessages(nextMessages);
    setInput("");
    setAttachments([]);
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/career-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: visibleText,
          attachments: currentAttachments.map(({ name, text: fileText, mime, data }) => ({ name, text: fileText, mime, data })),
          history: nextMessages.slice(1, -1).slice(-10).map(({ role, text: content }) => ({ role, text: content })),
          assistantMode,
          specialist,
          search
        })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!response.ok) throw new Error(data.error || "Unable to get a response.");
      setMessages((current) => [...current, { role: "model", text: data.reply, sources: Array.isArray(data.sources) ? data.sources : [] }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="assistant-page">
      <header className="employer-topbar">
        <Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg?v=20270101" alt="WORKLY" /></Link>
        <Link href="/career" className="employer-back"><ArrowLeft size={17} /> My career</Link>
      </header>
      <section className="assistant-layout">
        <div className="assistant-heading">
          <p className="eyebrow">THE WORK FRIEND</p>
          <h1 className="page-title">What's the move?</h1>
          <p className="muted assistant-lead">Less corporate waffle. More getting things done. CVs, interviews, code, plans and whatever else is on your plate.</p>
        </div>
        <div className="assistant-chat">
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`assistant-message ${message.role}`} key={index}>
                <span className="assistant-avatar">{message.role === "model" ? <Bot size={18} /> : <UserRound size={18} />}</span>
                <div className="assistant-bubble">
                  <div className="assistant-message-text">{message.text}</div>
                  {message.sources && message.sources.length > 0 && (
                    <div className="assistant-sources">
                      <strong>Sources</strong>
                      {message.sources.map((source) => <a key={source.uri} href={source.uri} target="_blank" rel="noreferrer">{source.title}</a>)}
                    </div>
                  )}
                  {message.role === "model" && index > 0 && (
                    <div className="assistant-downloads">
                      <button type="button" onClick={() => downloadDocument(message.text, "workly-document", "doc")}><Download size={15} /> Download Word</button>
                      <button type="button" onClick={() => downloadDocument(message.text, "workly-document", "txt")}><FileText size={15} /> Download TXT</button>
                    </div>
                  )}
                </div>
              </article>
            ))}
            {loading && <article className="assistant-message model"><span className="assistant-avatar"><Bot size={18} /></span><div className="assistant-bubble assistant-thinking">Working on it…</div></article>}
          </div>
          {messages.length === 1 && <div className="assistant-suggestions">
            <p>Pick your current headache</p>
            {suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => sendMessage(undefined, suggestion)}>{suggestion}</button>)}
          </div>}
          {attachments.length > 0 && <div className="assistant-attachment-list">
            {attachments.map((file, index) => <div className="assistant-attachment" key={file.name + index}><FileText size={16} /><span>{file.name}</span><button type="button" onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))} aria-label={"Remove " + file.name}><X size={16} /></button></div>)}
          </div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <form className="assistant-composer" onSubmit={sendMessage}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Drop the question here…" rows={3} maxLength={14000} disabled={loading} />
            <div className="assistant-tools-row">
              <label>Response
                <select value={assistantMode} onChange={(event) => setAssistantMode(event.target.value)} disabled={loading}>
                  <option value="automatic">Automatic</option><option value="quick">Quick</option><option value="balanced">Balanced</option><option value="deep">Deep Think</option>
                </select>
              </label>
              <label>Focus
                <select value={specialist} onChange={(event) => setSpecialist(event.target.value)} disabled={loading}>
                  <option value="general">General</option><option value="career">Career</option><option value="developer">Developer</option><option value="researcher">Research</option><option value="creator">Writing</option><option value="analyst">Analysis</option><option value="scholar">Learning</option>
                </select>
              </label>
              <button type="button" className={search ? "assistant-search-button active" : "assistant-search-button"} onClick={() => setSearch((value) => !value)} disabled={loading} aria-pressed={search}><Search size={16} /> Web search {search ? "on" : "off"}</button>
            </div>
            <div className="assistant-composer-actions">
              <input ref={fileRef} type="file" multiple accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg,.webp,text/plain,text/markdown,text/csv,application/pdf,image/png,image/jpeg,image/webp" hidden onChange={(event) => addFiles(event.target.files)} />
              <button type="button" className="assistant-attach-button" onClick={() => fileRef.current?.click()} disabled={loading}><Paperclip size={17} /> Attach files</button>
              <button type="submit" disabled={loading || (!input.trim() && !attachments.length)} aria-label="Send message"><Send size={19} /> Send</button>
            </div>
          </form>
          <p className="assistant-disclaimer">Files: TXT, Markdown, CSV, PDF and common images, up to 5 MB each. Turn on web search when you need sources. Double-check important stuff before acting on it.</p>
        </div>
      </section>
    </main>
  );
}
