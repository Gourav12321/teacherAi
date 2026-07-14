import React from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Shield, Key, Compass, Server, ChevronLeft, ArrowRight } from "lucide-react";

export default function AboutPage() {
  const navigate = useNavigate();
  return (
    <div style={{ width: "100%", height: "100vh", overflowY: "auto", display: "flex", flexDirection: "column" }}>
      {/* Header Navigation */}
      <header style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "20px 40px",
        borderBottom: "1px solid var(--border-color)",
        backdropFilter: "var(--glass-backdrop)",
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "rgba(11, 15, 25, 0.7)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }} onClick={() => navigate("/workspace")}>
          <div className="brand-logo" style={{ width: "32px", height: "32px" }}>
            <GraduationCap size={16} />
          </div>
          <span className="brand-title" style={{ fontSize: "1.1rem" }}>Teacher.AI</span>
        </div>

        <nav style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <button 
            id="lnk-about-back"
            onClick={() => navigate("/workspace")}
            style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: "0.9rem" }}
            className="nav-hover"
          >
            ← Back to Workspace
          </button>
        </nav>

        <button 
          id="btn-about-back"
          onClick={() => navigate("/workspace")}
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border-color)",
            color: "white",
            borderRadius: "10px",
            padding: "10px 18px",
            fontWeight: "600",
            cursor: "pointer",
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "6px"
          }}
        >
          <ChevronLeft size={14} />
          <span>Back</span>
        </button>
      </header>

      {/* Main Content */}
      <main style={{ flexGrow: 1, padding: "40px 24px", maxWidth: "850px", margin: "0 auto", width: "100%" }}>
        <section style={{ marginBottom: "40px", textAlign: "center" }}>
          <h1 style={{ fontSize: "2.4rem", fontWeight: "800", marginBottom: "12px" }}>How Teacher.AI Works</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem", lineHeight: "1.6" }}>
            Explore the local-first, memory-persistent framework built for zero-cost personalized learning.
          </p>
        </section>

        {/* Q&A Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginBottom: "40px" }}>
          
          <div className="glass-panel" style={{ padding: "24px", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
              <Shield size={20} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "#fff" }}>Is my data private?</h2>
            </div>
            <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", lineHeight: "1.6" }}>
              **Yes, 100%.** By default, all your user profiles, attempts, learning styles, and past explanation logs are saved strictly on your local machine using a **local MongoDB instance** and a **local ChromaDB vector folder**. Your conversations do not leave your system unless you explicitly enable cloud API fallbacks.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: "24px", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
              <Key size={20} style={{ color: "var(--success)" }} />
              <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "#fff" }}>How do I connect to Google Gemini?</h2>
            </div>
            <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "12px" }}>
              To swap from offline Ollama to fast Google Gemini cloud models (completely free on the developer tier):
            </p>
            <ol style={{ fontSize: "0.9rem", color: "var(--text-secondary)", paddingLeft: "20px", lineHeight: "1.6" }}>
              <li>Visit <strong><a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary)" }}>Google AI Studio</a></strong>.</li>
              <li>Create and copy a free API key.</li>
              <li>Open <code>backend/.env</code> in your project, and replace the placeholder:
                <pre style={{ background: "rgba(0,0,0,0.3)", padding: "10px", borderRadius: "6px", margin: "8px 0", fontSize: "0.8rem", color: "#A78BFA", overflowX: "auto" }}>
                  GEMINI_API_KEY=AIzaSyYourCopiedKeyHere
                </pre>
              </li>
              <li>Restart the backend (run <code>npm start</code> in the backend folder).</li>
            </ol>
          </div>

          <div className="glass-panel" style={{ padding: "24px", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
              <Compass size={20} style={{ color: "var(--warning)" }} />
              <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "#fff" }}>How does Mastery-Based tracking work?</h2>
            </div>
            <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", lineHeight: "1.6" }}>
              Unlike standard chatbots that forget everything when you close the session, Teacher.AI uses **structured profiles**. When you answer the tutor's follow-up question correctly, your mastery score for that chapter increases (+0.15). If you are confused, it decreases (-0.15). Once a chapter's score reaches **80% (0.80)**, the system auto-completes it and unlocks the next chapter on your roadmap tree.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: "24px", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
              <Server size={20} style={{ color: "#F472B6" }} />
              <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "#fff" }}>What are the database fallback features?</h2>
            </div>
            <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", lineHeight: "1.6" }}>
              We've engineered **resilient fallback systems**. If your local MongoDB is down, the server automatically boots in **In-Memory mode**, storing progress in temporary cache maps so you can still study and progress. If ChromaDB is down, the chat continues gracefully without crashing.
            </p>
          </div>

        </div>

        {/* Call to action */}
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <button
            onClick={() => navigate("/workspace")}
            style={{
              background: "var(--primary)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "14px 28px",
              fontWeight: "600",
              fontSize: "1rem",
              cursor: "pointer",
              boxShadow: "0 4px 14px var(--primary-glow)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "0 auto"
            }}
          >
            <span>Enter Study Room</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        padding: "20px 40px",
        borderTop: "1px solid var(--border-color)",
        background: "rgba(11, 15, 25, 0.9)",
        textAlign: "center",
        fontSize: "0.8rem",
        color: "var(--text-muted)",
        marginTop: "40px"
      }}>
        <p>© 2026 Teacher.AI. Architecture documentation.</p>
      </footer>
    </div>
  );
}
