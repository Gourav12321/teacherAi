import React, { useState, useEffect, useRef } from "react";
import { Send, Trash2, RefreshCw, Menu } from "lucide-react";

// Quick-reply button sets that appear contextually
const COMPREHENSION_BUTTONS = [
  { label: "✅ Completely understood",  value: "Yes, I completely understood this topic!", color: "#10B981" },
  { label: "🤔 Need another explanation", value: "Please explain a bit more, I didn't quite get it.", color: "#F59E0B" },
  { label: "💻 Show more examples",    value: "Please show me some more examples.", color: "#6366F1" },
  { label: "❓ Ask doubts",            value: "I have a doubt —", color: "#8B5CF6", openInput: true },
];

const ASSESSMENT_BUTTONS = [
  { label: "📝 Submit my answers",     value: "Here is my assessment attempt:", color: "#6366F1", openInput: true },
  { label: "🔁 Read question again",   value: "Please explain the previous question again.", color: "#64748B" },
];

// Detect what kind of quick-reply context the last AI message needs
function detectQuickReplyContext(content) {
  if (!content) return null;
  const lower = content.toLowerCase();
  if (lower.includes("kya aapko ye topic samajh aaya") || lower.includes("completely understood") || lower.includes("need another explanation")) {
    return "comprehension";
  }
  if (lower.includes("[assessment_ready]") || lower.includes("mcq") || lower.includes("true/false") || lower.includes("fill in the blank") || (lower.includes("q1.") && lower.includes("q2."))) {
    return "assessment";
  }
  return null;
}

// Render rich markdown: code blocks, bold, inline code, line breaks
function RenderContent({ content }) {
  if (!content) return null;

  // Strip signal tokens from display
  const cleaned = content
    .replace(/\[TOPIC_COMPLETE:[^\]]*\]/g, "")
    .replace(/\[TOPIC_RETRY:[^\]]*\]/g, "")
    .replace(/\[ASSESSMENT_READY\]/g, "")
    .trim();

  const parts = cleaned.split(/(```[\s\S]*?```)/g);

  return parts.map((part, i) => {
    if (part.startsWith("```")) {
      const match = part.match(/```(\w*)\n?([\s\S]*?)```/);
      const lang  = match?.[1] || "";
      const code  = match?.[2] || part.slice(3, -3);
      return (
        <pre key={i} style={{ margin: "12px 0", borderRadius: 8, overflow: "auto" }}>
          {lang && <div style={{ fontSize: "0.65rem", color: "#94A3B8", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>{lang}</div>}
          <code>{code.trim()}</code>
        </pre>
      );
    }

    // Bold **text**
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={i}>
        {boldParts.map((bp, bi) => {
          if (bp.startsWith("**") && bp.endsWith("**")) {
            return <strong key={bi} style={{ color: "#E2E8F0" }}>{bp.slice(2, -2)}</strong>;
          }
          // Inline code `x`
          const inlineParts = bp.split(/(`[^`\n]+`)/g);
          return (
            <span key={bi}>
              {inlineParts.map((ip, ii) => {
                if (ip.startsWith("`") && ip.endsWith("`")) {
                  return <code key={ii}>{ip.slice(1, -1)}</code>;
                }
                return ip.split("\n").map((line, li, arr) => (
                  <React.Fragment key={li}>
                    {line}
                    {li < arr.length - 1 && <br />}
                  </React.Fragment>
                ));
              })}
            </span>
          );
        })}
      </span>
    );
  });
}

export default function ChatWindow({
  currentSubject,
  messages,
  onSendMessage,
  onResetProgress,
  isLoading,
  onToggleSidebar,
  className,
}) {
  const [input, setInput]                 = useState("");
  const [pendingPrefix, setPendingPrefix]  = useState("");
  const messagesEndRef  = useRef(null);
  const textareaRef     = useRef(null);

  // Auto-resize textarea height as content grows
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const text = (pendingPrefix + input).trim();
    if (!text || isLoading) return;
    onSendMessage(text);
    setInput("");
    setPendingPrefix("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  // Enter = submit, Shift+Enter = newline
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleQuickReply = (btn) => {
    if (btn.openInput) {
      // Pre-fill prefix and focus input so student can type rest
      setPendingPrefix(btn.value + " ");
      setTimeout(() => document.getElementById("chat-input-field")?.focus(), 50);
    } else {
      onSendMessage(btn.value);
    }
  };

  // Determine context for last assistant message
  const lastAssistantMsg = [...messages].reverse().find(m => m.role === "assistant");
  const quickReplyCtx    = detectQuickReplyContext(lastAssistantMsg?.content || "");
  const quickButtons     = quickReplyCtx === "comprehension" ? COMPREHENSION_BUTTONS :
                           quickReplyCtx === "assessment"    ? ASSESSMENT_BUTTONS    : [];

  return (
    <div className={`chat-container glass-panel ${className || ""}`}>
      {/* Header */}
      <div className="chat-header" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button
          className="btn-hamburger"
          onClick={onToggleSidebar}
          title="Toggle sidebar"
        >
          <Menu size={18} />
        </button>
        <div className="chat-header-title" style={{ flexGrow: 1 }}>
          <h2>Subject: {currentSubject}</h2>
          <p>Personal AI Teacher — Adaptive Learning Session</p>
        </div>
        <button className="btn-reset" onClick={onResetProgress} title="Reset mastery scores">
          <Trash2 size={16} />
          <span>Reset Stats</span>
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{
            flexGrow: 1, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            color: "var(--text-secondary)", textAlign: "center", padding: 40,
          }}>
            <div style={{
              width: 64, height: 64,
              background: "var(--primary-glow)", color: "var(--primary)",
              borderRadius: "50%", display: "flex", alignItems: "center",
              justifyContent: "center", marginBottom: 16, fontSize: "1.8rem",
            }}>🎓</div>
            <h3 style={{ marginBottom: 8, color: "var(--text-primary)" }}>
              Start Learning {currentSubject}!
            </h3>
            <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", maxWidth: 300 }}>
              Click any <strong>topic card</strong> on the right panel to begin a structured lesson, or just type a question below.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`message-wrapper ${msg.role}`}>
              <div className="avatar">{msg.role === "user" ? "U" : "🎓"}</div>
              <div className="message-bubble">
                <RenderContent content={msg.content} />
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {isLoading && (
          <div className="message-wrapper assistant">
            <div className="avatar">🎓</div>
            <div className="typing-bubble">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick-reply buttons */}
      {!isLoading && quickButtons.length > 0 && (
        <div style={{
          padding: "10px 16px 0",
          display: "flex", gap: 8, flexWrap: "wrap",
          borderTop: "1px solid rgba(255,255,255,0.04)",
        }}>
          {quickButtons.map((btn, i) => (
            <button
              key={i}
              onClick={() => handleQuickReply(btn)}
              style={{
                background: `${btn.color}14`,
                border: `1px solid ${btn.color}35`,
                color: btn.color,
                borderRadius: 10, padding: "8px 14px",
                fontSize: "0.78rem", fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit",
                transition: "all 0.15s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = `${btn.color}25`;
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = `${btn.color}14`;
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="chat-input-form">
        {pendingPrefix && (
          <div style={{
            width: "100%", padding: "6px 12px",
            fontSize: "0.75rem", color: "#818CF8",
            background: "rgba(99,102,241,0.08)",
            borderRadius: "8px 8px 0 0",
            borderBottom: "1px solid rgba(99,102,241,0.15)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <span>{pendingPrefix}</span>
            <button type="button" onClick={() => setPendingPrefix("")} style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", fontSize: "0.9rem" }}>×</button>
          </div>
        )}
        <textarea
          ref={textareaRef}
          id="chat-input-field"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={pendingPrefix ? "Continue typing... (Enter to send, Shift+Enter for new line)" : `${currentSubject} ke baare mein kuch puchiye...`}
          className="chat-input"
          disabled={isLoading}
          rows={1}
          style={{
            resize: "none",
            overflow: "hidden",
            lineHeight: "1.5",
            borderRadius: pendingPrefix ? "0 0 12px 12px" : undefined,
          }}
        />
        <button type="submit" className="btn-send" disabled={isLoading || !input.trim()}>
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
