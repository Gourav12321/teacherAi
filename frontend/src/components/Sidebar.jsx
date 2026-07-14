import React from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, GraduationCap, Compass, CheckCircle2, Trophy, Flame, Target, Upload, FileText } from "lucide-react";



export default function Sidebar({
  userId,
  token,
  subjects = [],
  currentSubject,
  setCurrentSubject,
  learningStyle,
  weakAreas,
  syllabus = [],           // ← new: full chapter+topic data for current subject
  onStyleChange,
  onCreateSubject,
  isOpen,
  onLogout,
}) {
  const navigate = useNavigate();
  const [newSub, setNewSub] = React.useState("");
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadedMaterials, setUploadedMaterials] = React.useState([]);

  const fetchMaterials = React.useCallback(async () => {
    if (!userId || !currentSubject || !token) return;
    try {
      const BACKEND_URL = window.location.hostname === "localhost" 
        ? "http://localhost:5000/api" 
        : "/api";

      const response = await fetch(`${BACKEND_URL}/profile/${currentSubject}/materials`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUploadedMaterials(data.materials || []);
      }
    } catch (err) {
      console.error("Error fetching materials list:", err.message);
    }
  }, [userId, currentSubject, token]);

  React.useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);


  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !userId || !currentSubject) return;

    setIsUploading(true);
    try {
      const reader = new FileReader();

      if (file.type === "application/pdf") {
        reader.readAsDataURL(file); // base64
        reader.onload = async () => {
          const base64Content = reader.result.split(",")[1];
          await sendFileToBackend(file.name, null, base64Content);
        };
      } else {
        reader.readAsText(file); // txt/md
        reader.onload = async () => {
          await sendFileToBackend(file.name, reader.result, null);
        };
      }
    } catch (err) {
      console.error("File upload error:", err.message);
      alert("Error reading file: " + err.message);
      setIsUploading(false);
    }
  };

  const sendFileToBackend = async (fileName, textContent, base64Content) => {
    try {
      const BACKEND_URL = window.location.hostname === "localhost" 
        ? "http://localhost:5000/api" 
        : "/api";

      const response = await fetch(`${BACKEND_URL}/profile/${currentSubject}/upload-material`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ fileName, textContent, base64Content })
      });

      if (!response.ok) {
        throw new Error("Failed to process document on server.");
      }

      const data = await response.json();
      alert(`🎉 Success! "${fileName}" has been chunked and saved to RAG memory (Total fragments: ${data.chunks}). The AI Tutor will now teach prioritizing your uploaded context!`);
      fetchMaterials(); // Reload list instantly
    } catch (err) {
      console.error("Upload fail:", err.message);
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
      // Reset input element
      const fileInput = document.getElementById("rag-file-upload");
      if (fileInput) fileInput.value = "";
    }
  };



  const handleCreateCourseFromFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setIsUploading(true);
    try {
      let cleanedSubject = file.name.replace(/\.[^/.]+$/, "");
      const reader = new FileReader();

      if (file.type === "application/pdf") {
        reader.readAsDataURL(file); // base64
        reader.onload = async () => {
          const base64Content = reader.result.split(",")[1];
          await sendCreateCourseRequest(cleanedSubject, file.name, null, base64Content);
        };
      } else {
        reader.readAsText(file); // txt/md
        reader.onload = async () => {
          await sendCreateCourseRequest(cleanedSubject, file.name, reader.result, null);
        };
      }
    } catch (err) {
      console.error("Textbook course creation error:", err.message);
      alert("Error reading textbook file: " + err.message);
      setIsUploading(false);
    }
  };

  const sendCreateCourseRequest = async (subject, fileName, textContent, base64Content) => {
    try {
      const BACKEND_URL = window.location.hostname === "localhost" 
        ? "http://localhost:5000/api" 
        : "/api";

      const fetchUrl = `${BACKEND_URL}/profile/course-from-file`;
      const res = await fetch(fetchUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ subject, fileName, textContent, base64Content })
      });

      if (!res.ok) {
        throw new Error("Failed to compile textbook syllabus on server.");
      }

      const data = await res.json();
      onCreateSubject(data.subject, data);
      alert(`🎉 Textbook Course Created! Subject "${data.subject}" created. Chapters & topics dynamically compiled from "${fileName}". RAG indexing completed!`);
    } catch (err) {
      console.error("Create course from book failed:", err.message);
      alert(`Course creation failed: ${err.message}`);
    } finally {
      setIsUploading(false);
      const fileInput = document.getElementById("course-pdf-upload");
      if (fileInput) fileInput.value = "";
    }
  };

  const stylesList = [
    { value: "visual",        label: "Visual (ASCII/Charts)" },
    { value: "example-based", label: "Example-Based (Code Snippets)" },
    { value: "step-by-step",  label: "Step-by-Step (Bullet Points)" },
    { value: "analogy-based", label: "Analogy-Based (Real Life)" },
  ];

  const handleAddSubject = (e) => {
    e.preventDefault();
    if (!newSub.trim()) return;
    onCreateSubject(newSub.trim());
    setNewSub("");
  };

  // ── Derive progress data from syllabus ──────────────────────────────────
  const allTopics     = syllabus.flatMap(ch => ch.topics || []);
  const masteredTopics= allTopics.filter(t => t.status === "assessed");
  const taughtTopics  = allTopics.filter(t => t.status === "taught" || t.status === "understood");
  const totalTopics   = allTopics.length;
  const masteredCount = masteredTopics.length;
  const masteryPct    = totalTopics > 0 ? Math.round((masteredCount / totalTopics) * 100) : 0;

  // Streak: consecutive chapters with at least 1 mastered topic
  const chaptersWithMastery = syllabus.filter(ch =>
    ch.topics?.some(t => t.status === "assessed")
  ).length;

  // Recently mastered (last 3)
  const recentMastered = masteredTopics.slice(-3).reverse();

  return (
    <div className={`sidebar ${isOpen ? "open" : ""}`}>
      {/* Brand */}
      <div className="brand" style={{ cursor: "pointer" }} onClick={() => navigate("/workspace")}>
        <div className="brand-logo">
          <GraduationCap size={20} />
        </div>
        <div className="brand-title">Teacher.AI</div>
      </div>

      {/* Navigation */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "0 8px", marginBottom: 16, borderBottom: "1px solid var(--border-color)", paddingBottom: 12 }}>
        <button
          onClick={() => navigate("/explorer")}
          style={{ display: "flex", alignItems: "center", background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, padding: "6px 0", width: "100%", textAlign: "left", transition: "var(--transition-smooth)" }}
          className="nav-hover"
        >
          📁 Course Roadmaps
        </button>
      </div>

      {/* Scrollable Middle Content */}
      <div style={{ flex: 1, overflowY: "auto", paddingRight: 2, display: "flex", flexDirection: "column", gap: 16, marginBottom: 12 }} className="custom-scrollbar">


      {/* Student */}
      <div style={{ marginBottom: 20, paddingLeft: 8 }}>
        <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Student</p>
        <p style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff" }}>{userId}</p>
      </div>

      {/* Subjects */}
      <div className="section-label">Subjects</div>
      <div style={{ marginBottom: 8, display: "flex", flexDirection: "column", gap: 4 }}>
        {subjects.map(sub => (
          <div
            key={sub}
            className={`subject-item ${currentSubject === sub ? "active" : ""}`}
            onClick={() => setCurrentSubject(sub)}
          >
            <BookOpen size={15} />
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>
            {/* Show mastery badge if subject has progress */}
            {currentSubject === sub && masteredCount > 0 && (
              <span style={{ fontSize: "0.65rem", background: "rgba(16,185,129,0.2)", color: "#34D399", borderRadius: 100, padding: "1px 6px", fontWeight: 700, flexShrink: 0 }}>
                {masteredCount}✓
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Add Subject */}
      <form onSubmit={handleAddSubject} style={{ display: "flex", gap: 6, padding: "0 4px", marginBottom: 20 }}>
        <input
          type="text"
          value={newSub}
          onChange={e => setNewSub(e.target.value)}
          placeholder="New course name..."
          style={{ flexGrow: 1, background: "rgba(15,23,42,0.6)", border: "1px solid var(--border-color)", borderRadius: 8, padding: "6px 10px", fontSize: "0.8rem", color: "var(--text-primary)", outline: "none" }}
        />
        <button type="submit" style={{ background: "var(--primary)", color: "#fff", border: "none", borderRadius: 8, padding: "0 10px", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
          Add
        </button>
      </form>

      {/* Create Subject from Book */}
      <div style={{ padding: "0 4px", marginBottom: "20px" }}>
        <label 
          htmlFor="course-pdf-upload" 
          className="nav-hover"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            padding: "8px 10px",
            background: "rgba(99, 102, 241, 0.08)",
            border: "1px dashed rgba(99, 102, 241, 0.25)",
            borderRadius: "8px",
            color: "#A5B4FC",
            fontSize: "0.76rem",
            fontWeight: "600",
            cursor: isUploading ? "not-allowed" : "pointer",
            transition: "var(--transition-smooth)",
            width: "100%"
          }}
        >
          <BookOpen size={13} />
          <span>{isUploading ? "Extracting Book..." : "Create Course from Book"}</span>
          <input 
            type="file" 
            id="course-pdf-upload" 
            accept=".pdf,.txt,.md" 
            onChange={handleCreateCourseFromFile} 
            style={{ display: "none" }}
            disabled={isUploading}
          />
        </label>
      </div>


      {/* Learning Style */}
      <div className="section-label">Learning Style</div>
      <div className="style-selector" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "var(--text-secondary)", paddingLeft: 8, marginBottom: 6 }}>
          <Compass size={13} />
          <span>Preferred Mode</span>
        </div>
        <select value={learningStyle} onChange={e => onStyleChange(e.target.value)} className="style-dropdown">
          {stylesList.map(st => (
            <option key={st.value} value={st.value}>{st.label}</option>
          ))}
        </select>
      </div>

      {/* ── TOPIC MASTERY PROGRESS (replaces Needs Review) ── */}
      <div className="section-label" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>📊 My Progress</span>
        {masteredCount > 0 && (
          <span style={{ fontSize: "0.65rem", color: "#34D399", fontWeight: 700 }}>{masteryPct}% done</span>
        )}
      </div>

      <div style={{ flexGrow: 1, overflowY: "auto", paddingLeft: 2 }}>

        {/* Overall progress bar */}
        {totalTopics > 0 && (
          <div style={{ marginBottom: 14, padding: "10px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 10, border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 5 }}>
                <Target size={11} /> Topics
              </span>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: masteredCount > 0 ? "#34D399" : "var(--text-muted)" }}>
                {masteredCount}/{totalTopics}
              </span>
            </div>
            {/* Progress bar */}
            <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${masteryPct}%`, background: "linear-gradient(90deg, #6366F1, #34D399)", borderRadius: 3, transition: "width 0.6s ease" }} />
            </div>

            {/* In-progress count */}
            {taughtTopics.length > 0 && (
              <div style={{ marginTop: 8, fontSize: "0.68rem", color: "#818CF8", display: "flex", alignItems: "center", gap: 4 }}>
                <Flame size={10} /> {taughtTopics.length} topic{taughtTopics.length > 1 ? "s" : ""} in progress
              </div>
            )}
          </div>
        )}

        {/* Chapter breakdown */}
        {syllabus.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
            {syllabus.map((ch, i) => {
              const chTotal    = ch.topics?.length || 0;
              const chMastered = ch.topics?.filter(t => t.status === "assessed").length || 0;
              if (chTotal === 0) return null;
              const pct = Math.round((chMastered / chTotal) * 100);
              const isActive = ch.status === "active";
              return (
                <div key={ch.id} style={{ padding: "8px 10px", borderRadius: 8, background: isActive ? "rgba(99,102,241,0.06)" : "rgba(255,255,255,0.01)", border: `1px solid ${ch.status === "completed" ? "rgba(16,185,129,0.2)" : isActive ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                    <span style={{ fontSize: "0.72rem", fontWeight: 600, color: ch.status === "completed" ? "#34D399" : isActive ? "#E2E8F0" : "#475569", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "75%" }}>
                      {ch.status === "completed" ? "✅ " : isActive ? "▶ " : "🔒 "}{ch.title}
                    </span>
                    <span style={{ fontSize: "0.65rem", fontWeight: 700, color: ch.status === "completed" ? "#34D399" : "#475569", flexShrink: 0 }}>
                      {chMastered}/{chTotal}
                    </span>
                  </div>
                  <div style={{ height: 3, background: "rgba(255,255,255,0.05)", borderRadius: 2 }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: ch.status === "completed" ? "#34D399" : "#6366F1", borderRadius: 2, transition: "width 0.5s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recently mastered topics */}
        {recentMastered.length > 0 && (
          <>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6, paddingLeft: 4 }}>
              🏆 Recently Mastered
            </div>
            {recentMastered.map((t, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)", marginBottom: 5 }}>
                <CheckCircle2 size={12} style={{ color: "#34D399", flexShrink: 0 }} />
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "#A7F3D0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
              </div>
            ))}
          </>
        )}

        {/* Empty state */}
        {totalTopics === 0 && (
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", paddingLeft: 8, fontStyle: "italic" }}>
            Start a topic to track progress here.
          </p>
        )}

        {totalTopics > 0 && masteredCount === 0 && (
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", paddingLeft: 8, fontStyle: "italic" }}>
            Complete topic assessments to track mastery here.
          </p>
        )}
      </div>

      {/* RAG Reference Notes Uploader */}
      {currentSubject && (
        <div style={{ marginTop: "16px", padding: "12px 8px", borderTop: "1px solid var(--border-color)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", marginBottom: "8px" }}>
            <FileText size={12} />
            <span>Study Materials (RAG)</span>
          </div>

          {/* List of uploaded documents */}
          {uploadedMaterials.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "12px", maxHeight: "120px", overflowY: "auto" }} className="custom-scrollbar">
              {uploadedMaterials.map((doc, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "6px", 
                    padding: "6px 8px", 
                    borderRadius: "6px", 
                    background: "rgba(255, 255, 255, 0.03)", 
                    border: "1px solid rgba(255, 255, 255, 0.05)" 
                  }}
                >
                  <FileText size={11} style={{ color: "#818CF8", flexShrink: 0 }} />
                  <span 
                    title={doc.name} 
                    style={{ 
                      fontSize: "0.68rem", 
                      color: "var(--text-secondary)", 
                      overflow: "hidden", 
                      textOverflow: "ellipsis", 
                      whiteSpace: "nowrap", 
                      flexGrow: 1 
                    }}
                  >
                    {doc.name}
                  </span>
                  <span style={{ fontSize: "0.6rem", color: "var(--text-muted)", flexShrink: 0 }}>
                    ({doc.chunkCount} ch)
                  </span>
                </div>
              ))}
            </div>
          )}
          
          <label 
            htmlFor="rag-file-upload"
            className="nav-hover"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px 10px",
              background: "rgba(255, 255, 255, 0.02)",
              border: "1px dashed rgba(255, 255, 255, 0.15)",
              borderRadius: "10px",
              cursor: isUploading ? "not-allowed" : "pointer",
              textAlign: "center",
              transition: "var(--transition-smooth)"
            }}
          >
            <Upload size={16} style={{ color: "var(--text-secondary)", marginBottom: "4px" }} />
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", fontWeight: "500" }}>
              {isUploading ? "Uploading..." : "Upload Notes/PDF"}
            </span>
            <input 
              type="file" 
              id="rag-file-upload" 
              accept=".pdf,.txt,.md" 
              onChange={handleFileUpload} 
              style={{ display: "none" }}
              disabled={isUploading}
            />
          </label>
          
          {isUploading && (
            <div style={{ fontSize: "0.65rem", color: "#818CF8", marginTop: "6px", textAlign: "center" }}>
              ⏳ Splitting & indexing into vector RAG...
            </div>
          )}
        </div>
      )}


      </div> {/* End Scrollable Middle Content */}

      {/* Switch / Logout */}
      <div style={{ padding: "8px 4px", borderTop: "1px solid var(--border-color)", marginTop: 8 }}>
        <button
          onClick={onLogout}
          style={{ width: "100%", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)", color: "#F87171", borderRadius: 8, padding: "8px", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", transition: "var(--transition-smooth)" }}
        >
          Switch Student / Logout
        </button>
      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 12, fontSize: "0.7rem", color: "var(--text-muted)", textAlign: "center" }}>
        Local Engine: Ollama
      </div>
    </div>
  );
}
