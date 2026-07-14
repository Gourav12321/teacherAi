import React, { useState } from "react";
import {
  CheckCircle2, Circle, Lock, Compass, Play,
  GraduationCap, ChevronDown, ChevronRight,
  Clock, Zap, BookOpen, Target
} from "lucide-react";

const DIFF_COLOR = {
  "Beginner":     { bg: "rgba(16,185,129,0.12)", text: "#34D399" },
  "Intermediate": { bg: "rgba(245,158,11,0.12)", text: "#FBBF24" },
  "Advanced":     { bg: "rgba(239,68,68,0.12)",  text: "#F87171" },
};

function DiffBadge({ level }) {
  const c = DIFF_COLOR[level] || DIFF_COLOR["Beginner"];
  return (
    <span style={{
      display: "inline-block",
      background: c.bg, color: c.text,
      fontSize: "0.65rem", fontWeight: 700,
      padding: "2px 8px", borderRadius: 100,
      letterSpacing: "0.04em",
    }}>{level}</span>
  );
}

function TopicCard({ topic, chapterId, isChapterActive, onTopicSelect, isLoadingTopic }) {
  const statusColor = {
    "unseen":    { dot: "#475569", label: "Not started" },
    "taught":    { dot: "#6366F1", label: "Taught" },
    "understood":{ dot: "#F59E0B", label: "Understood" },
    "assessed":  { dot: "#10B981", label: "✓ Mastered" },
  }[topic.status] || { dot: "#475569", label: "Not started" };

  const canClick = isChapterActive && topic.status !== "assessed";

  return (
    <div
      onClick={() => canClick && onTopicSelect(chapterId, topic.name)}
      style={{
        background:  topic.status === "assessed"
          ? "rgba(16,185,129,0.06)"
          : canClick ? "rgba(99,102,241,0.04)" : "rgba(255,255,255,0.01)",
        border: `1px solid ${
          topic.status === "assessed"  ? "rgba(16,185,129,0.25)" :
          canClick                     ? "rgba(99,102,241,0.15)"  :
                                         "rgba(255,255,255,0.04)"
        }`,
        borderRadius: 12,
        padding: "14px 16px",
        cursor: canClick ? "pointer" : "default",
        transition: "all 0.2s ease",
        opacity: !isChapterActive ? 0.45 : 1,
        marginBottom: 8,
      }}
      onMouseEnter={e => { if (canClick) e.currentTarget.style.borderColor = "rgba(99,102,241,0.4)"; }}
      onMouseLeave={e => { if (canClick) e.currentTarget.style.borderColor = topic.status === "assessed" ? "rgba(16,185,129,0.25)" : "rgba(99,102,241,0.15)"; }}
    >
      {/* Topic header row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: statusColor.dot, flexShrink: 0, marginTop: 2,
          }} />
          <span style={{
            fontSize: "0.85rem", fontWeight: 600,
            color: topic.status === "assessed" ? "#34D399" : "#E2E8F0",
          }}>
            {topic.name}
          </span>
        </div>
        <DiffBadge level={topic.difficulty} />
      </div>

      {/* Synopsis */}
      <p style={{ fontSize: "0.76rem", color: "#64748B", lineHeight: 1.55, marginBottom: 8, paddingLeft: 16 }}>
        {topic.synopsis}
      </p>

      {/* Meta row */}
      <div style={{ display: "flex", gap: 14, paddingLeft: 16, flexWrap: "wrap" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.7rem", color: "#475569" }}>
          <Clock size={10} /> {topic.duration}
        </span>
        {topic.prerequisites && topic.prerequisites !== "None" && (
          <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.7rem", color: "#475569" }}>
            🔗 Needs: {topic.prerequisites}
          </span>
        )}
        <span style={{ fontSize: "0.7rem", color: statusColor.dot, fontWeight: 600 }}>
          {statusColor.label}
        </span>
      </div>

      {/* Outcome */}
      {topic.outcome && (
        <div style={{ paddingLeft: 16, marginTop: 8 }}>
          <span style={{ fontSize: "0.7rem", color: "#818CF8" }}>
            <Target size={10} style={{ display: "inline", marginRight: 4 }} />
            {topic.outcome}
          </span>
        </div>
      )}

      {/* Click prompt */}
      {canClick && (
        <div style={{
          marginTop: 10, paddingTop: 8,
          borderTop: "1px solid rgba(99,102,241,0.1)",
          fontSize: "0.7rem", color: "#6366F1", fontWeight: 600,
          display: "flex", alignItems: "center", gap: 4,
        }}>
          {isLoadingTopic ? "⏳ Loading..." : "▶ Click to start this topic"}
        </div>
      )}
    </div>
  );
}

function ChapterRow({ chapter, idx, isActive, isExpanded, onToggle, onSelectChapter, onTopicSelect, isLoadingTopic }) {
  const isLocked    = chapter.status === "locked";
  const isCompleted = chapter.status === "completed";
  const topicsTotal     = chapter.topics?.length || 0;
  const topicsDone      = chapter.topics?.filter(t => t.status === "assessed").length || 0;

  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      {/* Chapter header */}
      <div
        onClick={() => !isLocked && onToggle(chapter.id)}
        style={{
          display: "flex", gap: 12, padding: "14px 16px",
          borderRadius: 14,
          cursor: isLocked ? "not-allowed" : "pointer",
          background: isActive ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.01)",
          border:  isActive    ? "1px solid rgba(99,102,241,0.3)"  :
                   isCompleted ? "1px solid rgba(16,185,129,0.2)"  :
                                 "1px solid rgba(255,255,255,0.04)",
          transition: "all 0.2s",
          opacity: isLocked ? 0.5 : 1,
          marginBottom: 4,
        }}
        onMouseEnter={e => { if (!isLocked) e.currentTarget.style.borderColor = isActive ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.12)"; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = isActive ? "rgba(99,102,241,0.3)" : isCompleted ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.04)"; }}
      >
        {/* Status icon */}
        <div style={{ width: 20, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1 }}>
          {isCompleted ? <CheckCircle2 size={18} style={{ color: "#34D399" }} /> :
           isActive    ? <div style={{ position: "relative", display: "flex" }}>
                           <Circle size={18} style={{ color: "#6366F1" }} />
                           <span style={{ position: "absolute", top: 5, left: 5, width: 8, height: 8, borderRadius: "50%", background: "#6366F1", animation: "pulse 2s infinite" }} />
                         </div> :
                         <Lock size={15} style={{ color: "#475569" }} />}
        </div>

        {/* Chapter info */}
        <div style={{ flexGrow: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 3 }}>
            <span style={{ fontSize: "0.88rem", fontWeight: isActive ? 700 : 500, color: isActive ? "#fff" : "#CBD5E1", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {idx + 1}. {chapter.title}
            </span>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, flexShrink: 0, color: isCompleted ? "#34D399" : isActive ? "#818CF8" : "#475569" }}>
              {topicsDone}/{topicsTotal}
            </span>
          </div>
          <p style={{ fontSize: "0.74rem", color: "#475569", lineHeight: 1.4, marginBottom: 6 }}>
            {chapter.description}
          </p>
          {/* Progress bar */}
          <div style={{ height: 3, background: "rgba(255,255,255,0.05)", borderRadius: 2 }}>
            <div style={{
              height: "100%", borderRadius: 2,
              width: `${topicsTotal > 0 ? (topicsDone / topicsTotal) * 100 : chapter.masteryScore * 100}%`,
              background: isCompleted ? "#34D399" : "#6366F1",
              transition: "width 0.4s ease",
            }} />
          </div>

          {isActive && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 7, fontSize: "0.7rem", color: "#6366F1", fontWeight: 600 }}>
              <Play size={9} fill="#6366F1" />
              <span>Currently Studying — {chapter.activeTopic ? `Teaching: ${chapter.activeTopic}` : "Select a topic"}</span>
            </div>
          )}
        </div>

        {/* Expand toggle */}
        {!isLocked && topicsTotal > 0 && (
          <div style={{ color: "#475569", flexShrink: 0, alignSelf: "center" }}>
            {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </div>
        )}
      </div>

      {/* Topics panel */}
      {isExpanded && !isLocked && chapter.topics?.length > 0 && (
        <div style={{
          marginLeft: 32, marginBottom: 8,
          padding: "12px 12px 4px",
          background: "rgba(0,0,0,0.2)",
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.04)",
        }}>
          <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10, padding: "0 4px" }}>
            📚 Chapter Topics — click to start learning
          </div>
          {chapter.topics.map((topic, ti) => (
            <TopicCard
              key={ti}
              topic={topic}
              chapterId={chapter.id}
              isChapterActive={isActive || chapter.status === "completed"}
              onTopicSelect={onTopicSelect}
              isLoadingTopic={isLoadingTopic === topic.name}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ profileData, onSelectChapter, onTopicSelect, isLoadingTopic, className }) {
  const {
    subject       = "React.js",
    syllabus      = [],
    activeChapterId = "ch-1",
    learningStyle = "example-based",
  } = profileData;

  const [expandedChapterId, setExpandedChapterId] = useState(activeChapterId);

  const totalChapters     = syllabus.length;
  const completedChapters = syllabus.filter(c => c.status === "completed").length;
  const totalTopics  = syllabus.reduce((a, c) => a + (c.topics?.length || 0), 0);
  const doneTopic    = syllabus.reduce((a, c) => a + (c.topics?.filter(t => t.status === "assessed").length || 0), 0);

  const styleEmoji = {
    "visual":        "🎨 Visual",
    "example-based": "💻 Examples",
    "step-by-step":  "🔢 Steps",
    "analogy-based": "💡 Analogies",
  }[learningStyle] || learningStyle;

  const handleToggle = (chapterId) => {
    setExpandedChapterId(prev => prev === chapterId ? null : chapterId);
  };

  // Auto-expand active chapter when it changes
  React.useEffect(() => {
    setExpandedChapterId(activeChapterId);
  }, [activeChapterId]);

  return (
    <div className={`dashboard-container glass-panel ${className || ""}`}>
      {/* Header */}
      <div>
        <h2 className="dashboard-title">
          <GraduationCap size={20} className="text-primary" />
          <span>Course Roadmap</span>
        </h2>
        <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: 14 }}>
          {subject} — Structured Learning Tree
        </p>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 12 }}>
        <div className="stat-card">
          <div className="stat-label">Chapters Done</div>
          <div className="stat-value" style={{ color: "var(--primary)" }}>
            {completedChapters}/{totalChapters}
          </div>
          <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 3 }}>
            {totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0}% complete
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Topics Mastered</div>
          <div className="stat-value" style={{ color: doneTopic > 0 ? "var(--success)" : "var(--text-muted)" }}>
            {doneTopic}/{totalTopics}
          </div>
          <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 3 }}>
            Assessed &amp; verified
          </div>
        </div>
      </div>

      {/* Roadmap tree */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, position: "relative" }}>
        <h3 style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
          <BookOpen size={13} /> Learning Tree
        </h3>

        {/* Vertical connector line */}
        <div style={{
          position: "absolute", left: 25, top: 44, bottom: 20,
          width: 2, background: "rgba(255,255,255,0.04)", zIndex: 0,
        }} />

        {syllabus.length > 0 ? (
          syllabus.map((chapter, idx) => (
            <ChapterRow
              key={chapter.id}
              chapter={chapter}
              idx={idx}
              isActive={chapter.id === activeChapterId}
              isExpanded={expandedChapterId === chapter.id}
              onToggle={handleToggle}
              onSelectChapter={onSelectChapter}
              onTopicSelect={onTopicSelect}
              isLoadingTopic={isLoadingTopic}
            />
          ))
        ) : (
          <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)", fontStyle: "italic", fontSize: "0.85rem" }}>
            Generating course roadmap...
          </div>
        )}
      </div>

      {/* Learning style footer */}
      <div style={{
        marginTop: "auto", padding: "12px 14px",
        borderRadius: 10, background: "rgba(255,255,255,0.01)",
        border: "1px solid var(--border-color)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        fontSize: "0.78rem",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)" }}>
          <Compass size={13} style={{ color: "var(--primary)" }} />
          <span>Style:</span>
        </div>
        <span style={{ fontWeight: 600, color: "#A78BFA" }}>{styleEmoji}</span>
      </div>
    </div>
  );
}
