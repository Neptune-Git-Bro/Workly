"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Download, FileText, Paperclip, Send, UserRound, X } from "lucide-react";

type Message = { role: "user" | "model"; text: string };

const suggestions = [
  "Create a professional cover letter for a job application.",
  "Help me prepare for a junior developer interview.",
  "Build me a 30 day learning plan for a new skill.",
  "Review my CV and suggest improvements.",
  "Help me write a professional email to a recruiter."
];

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

export default function CareerAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "model", text: "Hi, I'm WORKLY Assistant. I can help with career tasks, professional writing, learning, planning, job applications and much more. You can also attach a text document for me to review. What would you like to work on?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attachment, setAttachment] = useState<{ name: string; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file?: File) {
    if (!file) return;
    if (!/\.(txt|md|csv)$/i.test(file.name)) {
      setError("For now, attach a TXT, Markdown or CSV file. You can paste content from a PDF or Word document into the chat.");
      return;
    }
    if (file.size > 100 * 1024) {
      setError("Please keep text attachments under 100 KB.");
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) throw new Error("That file appears to be empty.");
      setAttachment({ name: file.name, text: text.slice(0, 12000) });
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that file.");
    }
  }

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? input).trim();
    if ((!text && !attachment) || loading) return;
    const requestText = attachment
      ? `${text || "Please review the attached document and suggest useful improvements."}\n\nAttached file: ${attachment.name}\nDocument content:\n${attachment.text}`
      : text;
    const nextMessages = [...messages, { role: "user" as const, text: text || `Attached ${attachment?.name}` }];
    setMessages(nextMessages);
    setInput("");
    setAttachment(null);
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/career-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: requestText,
          history: nextMessages.slice(1, -1).slice(-8).map(({ role, text: content }) => ({ role, text: content }))
        })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!response.ok) throw new Error(data.error || "Unable to get a response.");
      setMessages((current) => [...current, { role: "model", text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="assistant-page">
      <header className="employer-topbar">
        <Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY" /></Link>
        <Link href="/career" className="employer-back"><ArrowLeft size={17} /> My career</Link>
      </header>
      <section className="assistant-layout">
        <div className="assistant-heading">
          <p className="eyebrow">WORKLY AI SUPPORT</p>
          <h1 className="page-title">WORKLY Assistant</h1>
          <p className="muted assistant-lead">Get help with career tasks, professional writing, learning, planning and your next move.</p>
        </div>
        <div className="assistant-chat">
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`assistant-message ${message.role}`} key={index}>
                <span className="assistant-avatar">{message.role === "model" ? <Bot size={18} /> : <UserRound size={18} />}</span>
                <div className="assistant-bubble">
                  <div className="assistant-message-text">{message.text}</div>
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
            <p>What can I help you with?</p>
            {suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => sendMessage(undefined, suggestion)}>{suggestion}</button>)}
          </div>}
          {attachment && <div className="assistant-attachment"><FileText size={17} /><span>{attachment.name}</span><button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment"><X size={16} /></button></div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <form className="assistant-composer" onSubmit={sendMessage}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask WORKLY anything…" rows={2} maxLength={2000} disabled={loading} />
            <div className="assistant-composer-actions">
              <input ref={fileRef} type="file" accept=".txt,.md,.csv,text/plain,text/markdown,text/csv" hidden onChange={(event) => handleFile(event.target.files?.[0])} />
              <button type="button" className="assistant-attach-button" onClick={() => fileRef.current?.click()} disabled={loading}><Paperclip size={17} /> Attach file</button>
              <button type="submit" disabled={loading || (!input.trim() && !attachment)} aria-label="Send message"><Send size={19} /> Send</button>
            </div>
          </form>
          <p className="assistant-disclaimer">You can attach TXT, Markdown or CSV files for review. Download AI responses as Word compatible documents or TXT files. AI can make mistakes, so review important details before using them.</p>
        </div>
      </section>
    </main>
  );
}
