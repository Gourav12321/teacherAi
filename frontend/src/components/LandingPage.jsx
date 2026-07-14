import React, { useState, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ─── Particle Canvas ─── */
function ParticleCanvas() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", e => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    });

    const N = 80;
    const pts = Array.from({ length: N }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.4 + 0.4,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const mx = mouseRef.current.x, my = mouseRef.current.y;

      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width)  p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
        if (d < 90) { p.x += (dx / d) * 1.5; p.y += (dy / d) * 1.5; }
      });

      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < 130) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(129,140,248,${0.13 * (1 - d / 130)})`;
            ctx.lineWidth = 0.7;
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, pts[i].r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(129,140,248,0.5)";
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} style={{
      position: "fixed", top: 0, left: 0,
      width: "100%", height: "100%",
      pointerEvents: "none", zIndex: 0,
    }} />
  );
}

/* ─── Counter ─── */
function Counter({ to, suffix = "", label, note }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    let done = false;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done) {
        done = true;
        let t0 = null;
        const D = 1500;
        const step = ts => {
          if (!t0) t0 = ts;
          const p = Math.min((ts - t0) / D, 1);
          setVal(Math.round(p * to));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { threshold: 0.2 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [to]);

  return (
    <div ref={ref} style={{ textAlign: "center", padding: "20px 12px" }}>
      <div style={{
        fontSize: "clamp(2.2rem,5vw,3.4rem)", fontWeight: 900,
        background: "linear-gradient(135deg,#818CF8,#34D399)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        backgroundClip: "text", lineHeight: 1.1,
      }}>
        {val}{suffix}
      </div>
      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#E2E8F0", marginTop: 8 }}>{label}</div>
      <div style={{ fontSize: "0.73rem", color: "#475569", marginTop: 4 }}>{note}</div>
    </div>
  );
}

/* ─── Login Modal ─── */
function LoginModal({ onClose, onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    gsap.fromTo(boxRef.current,
      { scale: 0.82, opacity: 0, y: 32 },
      { scale: 1, opacity: 1, y: 0, duration: 0.42, ease: "back.out(1.9)" }
    );
  }, [isRegister]);

  const submit = async e => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (window.location.origin.includes("localhost") ? "http://localhost:5000/api" : "/api");
    const endpoint = isRegister ? `${BACKEND_URL}/auth/register` : `${BACKEND_URL}/auth/login`;
    const payload = isRegister ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      localStorage.setItem("active_student_token", data.token);
      localStorage.setItem("active_student", data.user.name);
      localStorage.setItem("active_student_email", data.user.email);

      gsap.to(boxRef.current, {
        scale: 0.93, opacity: 0, duration: 0.18,
        onComplete: () => onLogin(data.token, data.user.name),
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(2,4,14,0.82)",
        backdropFilter: "blur(18px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}
    >
      <div ref={boxRef} style={{
        position: "relative",
        width: "100%", maxWidth: 420,
        background: "linear-gradient(145deg,rgba(13,20,40,0.98),rgba(18,27,55,0.98))",
        border: "1px solid rgba(99,102,241,0.4)",
        borderRadius: 24, padding: "40px 36px",
        boxShadow: "0 32px 80px rgba(0,0,0,0.7),0 0 80px rgba(99,102,241,0.13)",
      }}>
        <button onClick={onClose} style={{
          position: "absolute", top: 14, right: 14,
          background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 8, width: 30, height: 30, cursor: "pointer",
          color: "#94A3B8", fontSize: "1.1rem", display: "flex",
          alignItems: "center", justifyContent: "center",
        }}>×</button>

        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{
            width: 54, height: 54, borderRadius: 16, margin: "0 auto 12px",
            background: "linear-gradient(135deg,rgba(99,102,241,0.22),rgba(139,92,246,0.22))",
            border: "1px solid rgba(99,102,241,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.6rem",
            boxShadow: "0 8px 32px rgba(99,102,241,0.28)",
          }}>🎓</div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 800, color: "#F1F5F9", marginBottom: 6 }}>
            {isRegister ? "Create Study Account" : "Enter Study Room"}
          </h2>
          <p style={{ fontSize: "0.82rem", color: "#64748B", lineHeight: 1.5 }}>
            {isRegister ? "Create an account to track your courses" : "Log in to load your learning syllabus"}
          </p>
        </div>

        {errorMsg && (
          <div style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.25)",
            color: "#FCA5A5",
            fontSize: "0.82rem",
            borderRadius: 10,
            padding: "10px 14px",
            marginBottom: 16,
            textAlign: "center"
          }}>
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {isRegister && (
            <div>
              <label style={{
                fontSize: "0.68rem", fontWeight: 600, color: "#94A3B8",
                textTransform: "uppercase", letterSpacing: "0.08em", display: "block",
                marginBottom: 6
              }}>Full Name</label>
              <input
                type="text" value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Gourav Maurya"
                required
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 12, padding: "12px 14px",
                  fontSize: "0.95rem", color: "#F1F5F9",
                  outline: "none", fontFamily: "inherit",
                }}
              />
            </div>
          )}

          <div>
            <label style={{
              fontSize: "0.68rem", fontWeight: 600, color: "#94A3B8",
              textTransform: "uppercase", letterSpacing: "0.08em", display: "block",
              marginBottom: 6
            }}>Email Address</label>
            <input
              type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              style={{
                width: "100%", boxSizing: "border-box",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12, padding: "12px 14px",
                fontSize: "0.95rem", color: "#F1F5F9",
                outline: "none", fontFamily: "inherit",
              }}
            />
          </div>

          <div>
            <label style={{
              fontSize: "0.68rem", fontWeight: 600, color: "#94A3B8",
              textTransform: "uppercase", letterSpacing: "0.08em", display: "block",
              marginBottom: 6
            }}>Password</label>
            <input
              type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{
                width: "100%", boxSizing: "border-box",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12, padding: "12px 14px",
                fontSize: "0.95rem", color: "#F1F5F9",
                outline: "none", fontFamily: "inherit",
              }}
            />
          </div>

          <button type="submit" disabled={loading} style={{
            width: "100%", padding: "14px",
            background: "linear-gradient(135deg,#6366F1,#8B5CF6)",
            border: "none", borderRadius: 12,
            color: "#fff", fontWeight: 800, fontSize: "0.95rem",
            cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit",
            boxShadow: "0 8px 28px rgba(99,102,241,0.42)",
            transition: "transform 0.15s, box-shadow 0.15s",
            marginTop: 6,
            opacity: loading ? 0.7 : 1
          }}>
            {loading ? "Processing..." : (isRegister ? "Create Account →" : "Sign In →")}
          </button>

          <div style={{ textAlign: "center", marginTop: 10 }}>
            <span style={{ fontSize: "0.8rem", color: "#64748B" }}>
              {isRegister ? "Already have an account?" : "New to Teacher.AI?"}
            </span>{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setErrorMsg("");
              }}
              style={{
                background: "none", border: "none",
                color: "#818CF8", fontSize: "0.8rem", fontWeight: 700,
                cursor: "pointer", padding: 0, textDecoration: "underline"
              }}
            >
              {isRegister ? "Sign In" : "Register Now"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── MAIN COMPONENT ─── */
export default function LandingPage({ onLogin, activeUser }) {
  const [showModal, setShowModal] = useState(false);

  const navRef   = useRef(null);
  const heroRef  = useRef(null);
  const h1Ref    = useRef(null);
  const subRef   = useRef(null);
  const btnRef   = useRef(null);
  const badgeRef = useRef(null);

  /* Override global body/root styles that clip the landing page */
  useEffect(() => {
    document.body.classList.add("lp-active");
    return () => document.body.classList.remove("lp-active");
  }, []);

  /* Hero entrance animations */
  useEffect(() => {
    gsap.set([navRef.current, badgeRef.current, h1Ref.current, subRef.current, btnRef.current], {
      opacity: 0, y: 30,
    });

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(navRef.current,   { opacity: 1, y: 0, duration: 0.6 }, 0.1)
      .to(badgeRef.current, { opacity: 1, y: 0, duration: 0.5 }, 0.4)
      .to(h1Ref.current,    { opacity: 1, y: 0, duration: 0.7 }, 0.55)
      .to(subRef.current,   { opacity: 1, y: 0, duration: 0.65 }, 0.72)
      .to(btnRef.current,   { opacity: 1, y: 0, duration: 0.6 }, 0.88);

    gsap.to(h1Ref.current, {
      y: -12, duration: 3.5, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 1.4,
    });

    return () => ScrollTrigger.getAll().forEach(t => t.kill());
  }, []);

  const features = [
    { emoji: "🗺️", color: "#6366F1", title: "Dynamic Roadmaps",
      desc: "Get an AI-generated 5-chapter syllabus roadmap for any subject. Chapters unlock sequentially as you demonstrate concept mastery." },
    { emoji: "🧠", color: "#10B981", title: "Permanent Memory",
      desc: "Using ChromaDB and MongoDB, the tutor permanently tracks your mastery scores, weak areas, and session conversation history." },
    { emoji: "⚡", color: "#F59E0B", title: "Dual AI Engine",
      desc: "Dynamically routing queries between local offline Ollama (Qwen) and cloud-based Google Gemini for optimal speed and offline availability." },
    { emoji: "🔒", color: "#EC4899", title: "100% Private & Free",
      desc: "Zero cloud uploads, no monthly subscriptions. Run your workspace locally and keep your study data fully private." },
  ];

  const steps = [
    { n: "1", title: "Create Your Account", desc: "Sign up securely using your email and password. Teacher.AI loads your persistent learning session state instantly." },
    { n: "2", title: "Pick Any Subject", desc: "Choose from preloaded courses or type anything — React, Calculus, Guitar Theory. AI generates a full 5-chapter roadmap." },
    { n: "3", title: "Chat & Learn", desc: "Ask questions naturally. The AI adapts explanations based on your mastery level and preferred learning style (examples, theory, etc.)." },
    { n: "4", title: "Watch Your Tree Grow", desc: "Your roadmap tree unlocks chapter by chapter as you reach 80% mastery. Progress persists across every session, forever." },
  ];

  return (
    <>
      <style>{`
        .lp-page {
          position: relative;
          width: 100%;
          min-height: 100vh;
          background: #02040E;
          color: #F1F5F9;
          font-family: 'Outfit', 'Inter', system-ui, sans-serif;
          overflow-x: hidden;
        }

        /* ── Glow blobs ── */
        .lp-blob {
          position: fixed;
          border-radius: 50%;
          pointer-events: none;
          z-index: 0;
          filter: blur(80px);
          opacity: 0.22;
        }
        .lp-blob-1 {
          width: 700px; height: 700px;
          top: -200px; left: -150px;
          background: radial-gradient(circle, #6366F1, transparent 70%);
          animation: lpDrift1 16s ease-in-out infinite alternate;
        }
        .lp-blob-2 {
          width: 500px; height: 500px;
          top: 30%; right: -120px;
          background: radial-gradient(circle, #34D399, transparent 70%);
          animation: lpDrift2 20s ease-in-out infinite alternate;
        }
        .lp-blob-3 {
          width: 400px; height: 400px;
          bottom: 10%; left: 20%;
          background: radial-gradient(circle, #8B5CF6, transparent 70%);
          animation: lpDrift1 24s ease-in-out infinite alternate-reverse;
        }
        @keyframes lpDrift1 {
          from { transform: translate(0,0) scale(1); }
          to   { transform: translate(60px,-40px) scale(1.08); }
        }
        @keyframes lpDrift2 {
          from { transform: translate(0,0); }
          to   { transform: translate(-40px, 60px); }
        }

        /* ── Nav ── */
        .lp-nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 200;
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 5%;
          background: rgba(2,4,14,0.65);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-bottom: 1px solid rgba(255,255,255,0.04);
          width: 100%;
          box-sizing: border-box;
        }
        .lp-logo { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 1.05rem; }
        .lp-logo-icon {
          width: 34px; height: 34px; border-radius: 9px;
          background: linear-gradient(135deg,#6366F1,#8B5CF6);
          display: flex; align-items: center; justify-content: center;
          font-size: 1rem;
          box-shadow: 0 4px 16px rgba(99,102,241,0.45);
          flex-shrink: 0;
        }
        .lp-btn-nav {
          display: inline-flex; align-items: center; gap: 8px;
          background: linear-gradient(135deg,#6366F1,#8B5CF6);
          color: #fff; border: none; border-radius: 10px;
          padding: 10px 22px; font-weight: 700; font-size: 0.85rem;
          cursor: pointer; font-family: inherit;
          box-shadow: 0 4px 16px rgba(99,102,241,0.38);
          transition: transform 0.2s, box-shadow 0.2s;
          white-space: nowrap;
        }
        .lp-btn-nav:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(99,102,241,0.52); }

        /* ── Hero ── */
        .lp-hero {
          position: relative; z-index: 1;
          width: 100%;
          min-height: 100vh;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          text-align: center;
          padding: 130px 5% 80px;
          box-sizing: border-box;
        }

        .lp-badge {
          display: inline-flex; align-items: center; gap: 8px;
          background: rgba(99,102,241,0.1);
          border: 1px solid rgba(99,102,241,0.32);
          border-radius: 100px; padding: 7px 18px;
          font-size: 0.72rem; font-weight: 600; color: #A5B4FC;
          letter-spacing: 0.06em; margin-bottom: 28px;
          flex-wrap: wrap; justify-content: center;
        }
        .lp-badge-dot {
          width: 6px; height: 6px; border-radius: 50%; background: #34D399; flex-shrink: 0;
          animation: lpPulse 2s ease-in-out infinite;
        }
        @keyframes lpPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.35;transform:scale(0.65)} }

        .lp-h1 {
          font-size: clamp(2.6rem, 6.5vw, 5rem);
          font-weight: 900; line-height: 1.07;
          letter-spacing: -0.035em;
          max-width: 880px; width: 100%;
          margin: 0 auto 26px;
        }
        .lp-h1-grad {
          background: linear-gradient(130deg,#FFFFFF 0%,#C7D2FE 35%,#818CF8 60%,#34D399 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text;
          display: block;
        }

        .lp-sub {
          font-size: clamp(0.95rem, 2vw, 1.15rem);
          color: #64748B;
          max-width: 560px; width: 100%;
          line-height: 1.75; margin: 0 auto 44px;
        }

        .lp-cta-row {
          display: flex; gap: 14px; flex-wrap: wrap; justify-content: center;
          width: 100%;
        }
        .lp-btn-primary {
          display: inline-flex; align-items: center; gap: 10px;
          background: linear-gradient(135deg,#6366F1,#8B5CF6);
          color: #fff; border: none; border-radius: 14px;
          padding: 16px 34px; font-weight: 800; font-size: 1rem;
          cursor: pointer; font-family: inherit;
          box-shadow: 0 8px 32px rgba(99,102,241,0.45);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .lp-btn-primary:hover { transform: translateY(-3px); box-shadow: 0 18px 48px rgba(99,102,241,0.6); }
        .lp-btn-ghost {
          display: inline-flex; align-items: center; gap: 8px;
          background: rgba(255,255,255,0.04);
          color: #94A3B8; border: 1px solid rgba(255,255,255,0.12);
          border-radius: 14px; padding: 16px 28px;
          font-weight: 600; font-size: 1rem;
          cursor: pointer; font-family: inherit;
          transition: all 0.2s;
        }
        .lp-btn-ghost:hover { background: rgba(255,255,255,0.09); color: #E2E8F0; border-color: rgba(255,255,255,0.22); }

        .lp-scroll-hint {
          position: absolute; bottom: 30px; left: 50%;
          transform: translateX(-50%);
          width: 2px; height: 44px; border-radius: 2px;
          background: linear-gradient(to bottom, rgba(99,102,241,0.7), transparent);
          animation: lpScrollHint 2.2s ease-in-out infinite;
        }
        @keyframes lpScrollHint {
          0%,100%{opacity:0.25;transform:translateX(-50%) translateY(0)}
          50%{opacity:0.7;transform:translateX(-50%) translateY(10px)}
        }

        /* ── Stats ── */
        .lp-stats-section {
          position: relative; z-index: 1; width: 100%; box-sizing: border-box;
          padding: 60px 5%;
          border-top: 1px solid rgba(255,255,255,0.05);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .lp-stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          max-width: 800px; margin: 0 auto;
        }
        @media(max-width: 520px) {
          .lp-stats-grid { grid-template-columns: 1fr; }
        }

        /* ── Features ── */
        .lp-section {
          position: relative; z-index: 1; width: 100%;
          box-sizing: border-box;
          padding: 90px 5%;
        }
        .lp-section-inner { max-width: 1160px; margin: 0 auto; }
        .lp-eyebrow {
          font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em;
          color: #6366F1; text-transform: uppercase;
          text-align: center; margin-bottom: 12px;
        }
        .lp-section-title {
          font-size: clamp(1.7rem,4vw,2.7rem); font-weight: 800;
          color: #F1F5F9; line-height: 1.15; letter-spacing: -0.025em;
          text-align: center; margin-bottom: 12px;
        }
        .lp-section-sub {
          font-size: 1rem; color: #475569; text-align: center;
          line-height: 1.7; max-width: 540px; margin: 0 auto 52px;
        }
        .lp-features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 20px;
        }
        .lp-feat-card {
          background: rgba(15,23,42,0.65);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 20px; padding: 30px 26px;
          backdrop-filter: blur(16px);
          transition: transform 0.3s, border-color 0.3s, box-shadow 0.3s;
        }
        .lp-feat-card:hover { transform: translateY(-7px); }
        .lp-feat-icon {
          width: 50px; height: 50px; border-radius: 13px;
          display: flex; align-items: center; justify-content: center;
          font-size: 1.6rem; margin-bottom: 18px;
        }
        .lp-feat-title { font-size: 1.02rem; font-weight: 700; color: #E2E8F0; margin-bottom: 9px; }
        .lp-feat-desc  { font-size: 0.84rem; color: #475569; line-height: 1.7; }

        /* ── How it works ── */
        .lp-steps { display: flex; flex-direction: column; gap: 0; margin-top: 48px; }
        .lp-step {
          display: flex; gap: 22px; align-items: flex-start;
          padding: 28px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .lp-step:last-child { border-bottom: none; }
        .lp-step-num {
          flex-shrink: 0; width: 42px; height: 42px; border-radius: 12px;
          background: linear-gradient(135deg,#6366F1,#8B5CF6);
          display: flex; align-items: center; justify-content: center;
          font-weight: 900; font-size: 1rem; color: #fff;
          box-shadow: 0 6px 20px rgba(99,102,241,0.4);
        }
        .lp-step-title { font-size: 1rem; font-weight: 700; color: #E2E8F0; margin-bottom: 7px; }
        .lp-step-desc  { font-size: 0.85rem; color: "#475569"; line-height: 1.7; color: #475569; }

        /* ── CTA strip ── */
        .lp-cta-strip {
          position: relative; z-index: 1; width: 100%; box-sizing: border-box;
          padding: 90px 5%; text-align: center;
          background: linear-gradient(180deg,rgba(99,102,241,0.07) 0%,rgba(52,211,153,0.04) 100%);
          border-top: 1px solid rgba(255,255,255,0.04);
        }

        /* ── Footer ── */
        .lp-footer {
          position: relative; z-index: 1; width: 100%; box-sizing: border-box;
          padding: 24px 5%;
          border-top: 1px solid rgba(255,255,255,0.04);
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 10px;
          font-size: 0.74rem; color: #334155;
        }

        @media(max-width: 640px) {
          .lp-nav { padding: 14px 4%; }
          .lp-hero { padding: 110px 4% 70px; }
          .lp-section { padding: 60px 4%; }
          .lp-stats-section { padding: 40px 4%; }
          .lp-cta-strip { padding: 60px 4%; }
          .lp-footer { padding: 20px 4%; justify-content: center; text-align: center; }
          .lp-step { gap: 16px; }
          .lp-btn-primary, .lp-btn-ghost { padding: 14px 22px; font-size: 0.92rem; }
        }
      `}</style>

      <div className="lp-page">
        <ParticleCanvas />
        <div className="lp-blob lp-blob-1" />
        <div className="lp-blob lp-blob-2" />
        <div className="lp-blob lp-blob-3" />

        {/* ── NAV ── */}
        <nav className="lp-nav" ref={navRef}>
          <div className="lp-logo">
            <div className="lp-logo-icon">🎓</div>
            <span>Teacher.AI</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {activeUser ? (
              <>
                <span style={{ fontSize: "0.8rem", color: "#64748B" }}>
                  👋 <strong style={{ color: "#E2E8F0" }}>{activeUser}</strong>
                </span>
                <button className="lp-btn-nav" onClick={() => onLogin(localStorage.getItem("active_student_token"), activeUser)}>
                  Continue →
                </button>
              </>
            ) : (
              <button className="lp-btn-nav" onClick={() => setShowModal(true)}>
                🚀 Student Login
              </button>
            )}
          </div>
        </nav>

        {/* ── HERO ── */}
        <section className="lp-hero" ref={heroRef}>
          <div className="lp-badge" ref={badgeRef}>
            <span className="lp-badge-dot" />
            FREE · LOCAL-FIRST · PRIVATE · AI-POWERED
          </div>

          <h1 className="lp-h1" ref={h1Ref}>
            <span className="lp-h1-grad">Your Personal AI Tutor</span>
            <span style={{ display: "block", color: "#F1F5F9" }}>with Permanent Memory</span>
          </h1>

          <p className="lp-sub" ref={subRef}>
            Dynamic roadmaps for{" "}
            <span style={{ color: "#818CF8", fontWeight: 600 }}>any subject</span>.
            Chapter mastery tracking. Adapts to your style.
            Runs entirely on your machine — <strong style={{ color: "#E2E8F0" }}>free forever</strong>.
          </p>

          <div className="lp-cta-row" ref={btnRef}>
            {activeUser ? (
              <button className="lp-btn-primary" onClick={() => onLogin(localStorage.getItem("active_student_token"), activeUser)}>
                Continue as {activeUser} →
              </button>
            ) : (
              <button className="lp-btn-primary" onClick={() => setShowModal(true)}>
                Get Started — It's Free →
              </button>
            )}
            <button
              className="lp-btn-ghost"
              onClick={() => document.getElementById("lp-features").scrollIntoView({ behavior: "smooth" })}
            >
              See Features ↓
            </button>
          </div>

          <div className="lp-scroll-hint" />
        </section>

        {/* ── STATS ── */}
        <section className="lp-stats-section">
          <div className="lp-stats-grid">
            <Counter to={50}  suffix="+" label="Subjects Supported"   note="Any topic imaginable" />
            <Counter to={100} suffix="%" label="Memory Retention"     note="Across all sessions" />
            <Counter to={5}   suffix=""  label="Chapters per Roadmap" note="Structured tree" />
          </div>
        </section>

        {/* ── FEATURES ── */}
        <section className="lp-section" id="lp-features">
          <div className="lp-section-inner">
            <p className="lp-eyebrow">Why Teacher.AI</p>
            <h2 className="lp-section-title">Everything You Need to Master Any Subject</h2>
            <p className="lp-section-sub">
              Built for self-learners who demand structure, persistence, and privacy.
            </p>
            <div className="lp-features-grid">
              {features.map((f, i) => (
                <FeatCard key={i} {...f} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        <section className="lp-section" style={{ paddingTop: 0 }}>
          <div className="lp-section-inner" style={{ maxWidth: 780 }}>
            <p className="lp-eyebrow">Step by Step</p>
            <h2 className="lp-section-title">How It Works</h2>
            <div className="lp-steps">
              {steps.map((s, i) => (
                <StepRow key={i} {...s} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA STRIP ── */}
        <section className="lp-cta-strip">
          <p className="lp-eyebrow">Get Started in 10 Seconds</p>
          <h2 className="lp-section-title" style={{ marginBottom: 14 }}>
            Ready to Study Smarter?
          </h2>
          <p style={{ color: "#475569", fontSize: "0.97rem", marginBottom: 38, maxWidth: 480, margin: "14px auto 38px" }}>
            Enter your student name and your AI tutor is ready instantly. No sign-up, no credit card, no BS.
          </p>
          <button className="lp-btn-primary" onClick={() => setShowModal(true)}>
            Start Learning Free →
          </button>
        </section>

        {/* ── FOOTER ── */}
        <footer className="lp-footer">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="lp-logo-icon" style={{ width: 22, height: 22, borderRadius: 6, fontSize: "0.65rem" }}>🎓</div>
            <span style={{ fontWeight: 600, color: "#475569" }}>Teacher.AI</span>
          </div>
          <span>© 2026 Teacher.AI — Local. Private. Free.</span>
          <span>Powered by Ollama · ChromaDB · Gemini</span>
        </footer>
      </div>

      {showModal && (
        <LoginModal onClose={() => setShowModal(false)} onLogin={onLogin} />
      )}
    </>
  );
}

/* ── Feature Card ── */
function FeatCard({ emoji, color, title, desc, index }) {
  const ref = useRef(null);

  useEffect(() => {
    // Set initial state then animate when in view
    gsap.set(ref.current, { opacity: 0, y: 50 });
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        gsap.to(ref.current, {
          opacity: 1, y: 0, duration: 0.65, ease: "power3.out",
          delay: (index % 4) * 0.1,
        });
        obs.disconnect();
      }
    }, { threshold: 0.15 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [index]);

  return (
    <div
      ref={ref}
      className="lp-feat-card"
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = `${color}40`;
        e.currentTarget.style.boxShadow = `0 20px 50px ${color}18`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div className="lp-feat-icon" style={{ background: `${color}18`, border: `1px solid ${color}28` }}>
        {emoji}
      </div>
      <div className="lp-feat-title">{title}</div>
      <div className="lp-feat-desc">{desc}</div>
    </div>
  );
}

/* ── Step Row ── */
function StepRow({ n, title, desc, index }) {
  const ref = useRef(null);

  useEffect(() => {
    gsap.set(ref.current, { opacity: 0, x: -24 });
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        gsap.to(ref.current, {
          opacity: 1, x: 0, duration: 0.6, ease: "power3.out", delay: index * 0.1,
        });
        obs.disconnect();
      }
    }, { threshold: 0.15 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [index]);

  return (
    <div ref={ref} className="lp-step">
      <div className="lp-step-num">{n}</div>
      <div>
        <div className="lp-step-title">{title}</div>
        <div className="lp-step-desc">{desc}</div>
      </div>
    </div>
  );
}
