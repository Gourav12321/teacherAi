import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, GraduationCap, ChevronRight, RefreshCw } from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (window.location.origin.includes("localhost") ? "http://localhost:5000/api" : "/api");

export default function CoursesExplorer({ userId, token, subjects, onSelectSubject }) {
  const navigate = useNavigate();
  const [courseData, setCourseData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch profiles for all courses in parallel
  useEffect(() => {
    const fetchAllProfiles = async () => {
      setIsLoading(true);
      try {
        const profiles = await Promise.all(
          subjects.map(async (sub) => {
            const res = await fetch(`${BACKEND_URL}/profile/${sub}`, {
              headers: { "Authorization": `Bearer ${token}` }
            });
            if (!res.ok) throw new Error(`Failed to fetch profile for ${sub}`);
            return res.json();
          })
        );
        setCourseData(profiles);
      } catch (err) {
        console.error("Error loading explorer data:", err.message);
      } finally {
        setIsLoading(false);
      }
    };

    if (subjects && subjects.length > 0 && token) {
      fetchAllProfiles();
    }
  }, [subjects, userId, token]);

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
            id="lnk-explorer-back-work"
            onClick={() => navigate("/workspace")}
            style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: "0.9rem" }}
            className="nav-hover"
          >
            ← Back to Workspace
          </button>
        </nav>

        <button 
          id="btn-explorer-cta"
          onClick={() => onSelectSubject(subjects[0] || "React.js")}
          style={{
            background: "var(--primary)",
            color: "white",
            border: "none",
            borderRadius: "10px",
            padding: "10px 18px",
            fontWeight: "600",
            cursor: "pointer",
            fontSize: "0.85rem"
          }}
        >
          Study Room
        </button>
      </header>

      {/* Main Grid Section */}
      <main style={{ flexGrow: 1, padding: "40px 24px", maxWidth: "1200px", margin: "0 auto", width: "100%" }}>
        <section id="sec-explorer-hero" style={{ marginBottom: "40px" }}>
          <h1 style={{ fontSize: "2.2rem", fontWeight: "800", marginBottom: "10px" }}>Your Syllabus Roadmap Directory</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "1.05rem" }}>
            Monitor dynamic progress cards and syllabus paths for all active learning directories.
          </p>
        </section>

        {isLoading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "100px 0", color: "var(--text-secondary)", gap: "12px" }}>
            <RefreshCw className="animate-spin" size={32} style={{ animation: "spin 2s linear infinite" }} />
            <span>Syllabus profile metadata loading...</span>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "24px"
          }}>
            {courseData.map((course) => {
              const totalChapters = course.syllabus?.length || 0;
              const completedChapters = course.syllabus?.filter(c => c.status === "completed").length || 0;
              const avgScore = totalChapters > 0
                ? (course.syllabus.reduce((acc, c) => acc + c.masteryScore, 0) / totalChapters) * 100
                : 0;
              const activeChapter = course.syllabus?.find(c => c.id === course.activeChapterId) || course.syllabus?.[0];

              return (
                <div 
                  key={course.subject} 
                  className="glass-panel" 
                  style={{ 
                    padding: "24px", 
                    display: "flex", 
                    flexDirection: "column", 
                    border: "1px solid var(--border-color)",
                    transition: "var(--transition-smooth)"
                  }}
                >
                  {/* Card Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "16px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--primary)", fontSize: "0.8rem", fontWeight: "700", textTransform: "uppercase", marginBottom: "4px" }}>
                        <BookOpen size={12} />
                        <span>Syllabus Roadmaps</span>
                      </div>
                      <h2 style={{ fontSize: "1.3rem", fontWeight: "700", color: "#fff" }}>{course.subject}</h2>
                    </div>
                    <div style={{ 
                      background: "rgba(99, 102, 241, 0.1)", 
                      color: "var(--primary)", 
                      padding: "6px 12px", 
                      borderRadius: "8px", 
                      fontSize: "0.85rem",
                      fontWeight: "700" 
                    }}>
                      {avgScore.toFixed(0)}% Mastery
                    </div>
                  </div>

                  {/* Active Chapter Details */}
                  {activeChapter ? (
                    <div style={{ marginBottom: "20px", background: "rgba(255,255,255,0.01)", border: "1px solid rgba(255,255,255,0.02)", padding: "12px", borderRadius: "10px" }}>
                      <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", marginBottom: "2px" }}>Currently Studying</p>
                      <p style={{ fontSize: "0.85rem", color: "#fff", fontWeight: "600" }}>{activeChapter.title}</p>
                      <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "4px" }}>{activeChapter.description}</p>
                    </div>
                  ) : (
                    <div style={{ height: "70px" }}></div>
                  )}

                  {/* Progress info */}
                  <div style={{ marginTop: "auto" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "6px" }}>
                      <span>Chapters Mastered</span>
                      <span style={{ fontWeight: "700", color: "#fff" }}>{completedChapters} / {totalChapters}</span>
                    </div>
                    <div className="topic-bar-bg" style={{ height: "6px", marginBottom: "20px" }}>
                      <div 
                        className="topic-bar-fill" 
                        style={{ 
                          width: `${totalChapters > 0 ? (completedChapters / totalChapters) * 100 : 0}%`,
                          backgroundColor: "var(--primary)" 
                        }}
                      />
                    </div>

                    <button
                      id={`btn-open-course-${course.subject.replace(/\s+/g, "-")}`}
                      onClick={() => onSelectSubject(course.subject)}
                      style={{
                        width: "100%",
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid var(--border-color)",
                        color: "#fff",
                        borderRadius: "10px",
                        padding: "12px",
                        fontWeight: "600",
                        fontSize: "0.88rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        transition: "var(--transition-smooth)"
                      }}
                      className="btn-hover-primary"
                    >
                      <span>Study Workspace</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
        <p>© 2026 Teacher.AI. Directory console.</p>
      </footer>
    </div>
  );
}
