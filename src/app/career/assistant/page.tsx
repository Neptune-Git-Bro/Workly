"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Send, UserRound } from "lucide-react";

type Message = { role: "user" | "model"; text: string };

const suggestions = [
  "Help me improve my WORKLY profile.",
  "Explain what employers expect from a junior frontend developer.",
  "Help me prepare for a frontend developer interview.",
  "Review this job description and explain its requirements."
];

export default function CareerAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "model", text: "Hi, I'm the WORKLY Career Assistant. I can help with your profile, CV, job requirements, interviews and career planning. What would you like to work on?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? input).trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user" as const, text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/career-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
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
          <p className="eyebrow">GEMINI CAREER SUPPORT</p>
          <h1 className="page-title">Career assistant</h1>
          <p className="muted assistant-lead">Get practical help with your professional profile, job descriptions, CV and interviews.</p>
        </div>
        <div className="assistant-chat">
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`assistant-message ${message.role}`} key={index}>
                <span className="assistant-avatar">{message.role === "model" ? <Bot size={18} /> : <UserRound size={18} />}</span>
                <div className="assistant-bubble">{message.text}</div>
              </article>
            ))}
            {loading && <article className="assistant-message model"><span className="assistant-avatar"><Bot size={18} /></span><div className="assistant-bubble assistant-thinking">Thinking…</div></article>}
          </div>
          {messages.length === 1 && <div className="assistant-suggestions">
            <p>Try asking</p>
            {suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => sendMessage(undefined, suggestion)}>{suggestion}</button>)}
          </div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <form className="assistant-composer" onSubmit={sendMessage}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your CV, an interview, a job or your career…" rows={2} maxLength={2000} disabled={loading} />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send message"><Send size={19} /> Send</button>
          </form>
          <p className="assistant-disclaimer">AI can make mistakes. Check important details before using them in an application. Your profile details may be used to tailor replies. Chats are not saved to your WORKLY account.</p>
        </div>
      </section>
    </main>
  );
}
