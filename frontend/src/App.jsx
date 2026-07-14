import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import Dashboard from "./components/Dashboard";
import CoursesExplorer from "./components/CoursesExplorer";
import AboutPage from "./components/AboutPage";
import LandingPage from "./components/LandingPage";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (window.location.origin.includes("localhost") ? "http://localhost:5000/api" : "/api");

export default function App() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(() => localStorage.getItem("active_student") || "");
  const [token, setToken] = useState(() => localStorage.getItem("active_student_token") || "");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState("chat"); // "chat" | "roadmap"

  const [subjects, setSubjects] = useState(() => {
    const saved = localStorage.getItem(`subjects_list_${userId || "default"}`);
    return saved ? JSON.parse(saved) : ["React.js", "JavaScript", "Python", "Data Structures"];
  });

  const [currentSubject, setCurrentSubject] = useState("React.js");
  const [profileData, setProfileData] = useState({
    subject: "React.js",
    learningStyle: "example-based",
    topics: [],
    weakAreas: [],
    activeChapterId: "ch-1",
    syllabus: []
  });
  
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTopicName, setLoadingTopicName] = useState(null);
  // Tracks the current teaching phase & active topic for the AI state machine
  const [teachingState, setTeachingState] = useState(null); // { phase, activeTopic }

  // Sync subjects list to localStorage whenever subjects list or userId changes
  useEffect(() => {
    if (userId) {
      localStorage.setItem(`subjects_list_${userId}`, JSON.stringify(subjects));
    }
  }, [subjects, userId]);

  // Reset teaching state when subject changes
  useEffect(() => {
    setTeachingState(null);
  }, [currentSubject]);

  // Load user subjects when logging in
  useEffect(() => {
    if (userId) {
      const saved = localStorage.getItem(`subjects_list_${userId}`);
      if (saved) {
        setSubjects(JSON.parse(saved));
      } else {
        setSubjects(["React.js", "JavaScript", "Python", "Data Structures"]);
      }
    }
  }, [userId]);

  // 1. Fetch Student Profile on subject/user changes
  const fetchProfile = async () => {
    if (!userId || !token) return;
    try {
      const response = await fetch(`${BACKEND_URL}/profile/${currentSubject}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Failed to fetch profile");
      const data = await response.json();
      
      setProfileData({
        subject: data.subject,
        learningStyle: data.learningStyle,
        topics: data.topics,
        weakAreas: data.weakAreas,
        activeChapterId: data.activeChapterId,
        syllabus: data.syllabus
      });
    } catch (error) {
      console.error("Error fetching student profile:", error.message);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchProfile();
      
      // Load local chat history for the active subject (reload preservation)
      const savedChat = localStorage.getItem(`chat_history_${userId}_${currentSubject}`);
      if (savedChat) {
        setMessages(JSON.parse(savedChat));
      } else {
        setMessages([]);
      }
    }
  }, [currentSubject, userId]);

  // Save chat to localStorage whenever history changes
  const saveChatHistory = (newHistory) => {
    setMessages(newHistory);
    if (userId) {
      localStorage.setItem(`chat_history_${userId}_${currentSubject}`, JSON.stringify(newHistory));
    }
  };

  // 2. Handle sending messages
  const handleSendMessage = async (text) => {
    if (!userId) return;
    const newUserMessage = { role: "user", content: text };
    const updatedHistory = [...messages, newUserMessage];

    saveChatHistory(updatedHistory);
    setIsLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/chat`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          subject: currentSubject,
          message: text,
          history: messages,
          teachingState,
        }),
      });

      if (!response.ok) throw new Error("Tutor backend failed to reply");

      const data = await response.json();
      const newAssistantMessage = { role: "assistant", content: data.reply };
      saveChatHistory([...updatedHistory, newAssistantMessage]);

      // Update teaching state from response
      if (data.currentPhase) {
        setTeachingState({ phase: data.currentPhase, activeTopic: data.currentTopic || "" });
      }

      // Advance phase based on AI signals
      if (data.assessmentReady) {
        setTeachingState(prev => ({ ...prev, phase: "assessing" }));
      }
      if (data.topicComplete) {
        setTeachingState(null); // reset → let profile drive next phase
      }

      setTimeout(() => { fetchProfile(); }, 1500);

    } catch (error) {
      console.error("Error sending message:", error.message);
      const systemErrorMessage = { 
        role: "assistant", 
        content: "Oops! Could not connect to the backend server. Please make sure the backend engine is running and your database connections are active." 
      };
      saveChatHistory([...updatedHistory, systemErrorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Handle learning style manual change
  const handleStyleChange = async (newStyle) => {
    if (!userId) return;
    try {
      const response = await fetch(`${BACKEND_URL}/profile/${currentSubject}/style`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ learningStyle: newStyle })
      });

      if (!response.ok) throw new Error("Failed to update style");
      
      // Update state immediately
      setProfileData((prev) => ({ ...prev, learningStyle: newStyle }));
    } catch (error) {
      console.error("Error updating preferred learning style:", error.message);
    }
  };

  // 3b. Handle topic card click — starts structured lesson for that topic
  const handleTopicSelect = async (chapterId, topicName) => {
    if (!userId || loadingTopicName) return;
    setLoadingTopicName(topicName);
    try {
      const response = await fetch(`${BACKEND_URL}/chat/topic-select`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ subject: currentSubject, chapterId, topicName }),
      });
      if (!response.ok) throw new Error("Topic select failed");
      const data = await response.json();

      // Add AI's teaching message to chat
      const systemMsg = { role: "assistant", content: data.reply };
      const userTrigger = { role: "user", content: `Mujhe "${topicName}" topic padhao` };
      const newHistory = [...messages, userTrigger, systemMsg];
      saveChatHistory(newHistory);

      // Update teaching state
      setTeachingState({ phase: "teaching", activeTopic: topicName });

      // Refresh profile to show updated topic status
      setTimeout(() => { fetchProfile(); }, 1000);
    } catch (err) {
      console.error("Topic select error:", err.message);
    } finally {
      setLoadingTopicName(null);
    }
  };

  // 4. Handle selecting/switching active syllabus chapters
  const handleSelectChapter = async (chapterId) => {
    if (!userId) return;
    try {
      const response = await fetch(`${BACKEND_URL}/profile/${currentSubject}/active-chapter`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ activeChapterId: chapterId }),
      });
      if (!response.ok) throw new Error("Failed to switch active chapter");
      
      const data = await response.json();
      
      setProfileData((prev) => ({
        ...prev,
        activeChapterId: data.activeChapterId,
        syllabus: data.syllabus
      }));

      // Find chapter details to announce in chat
      const chapterObj = data.syllabus.find(c => c.id === chapterId);
      const systemNotice = {
        role: "assistant",
        content: `📝 **Chapter Focus Switched**: Ab hum **Chapter: ${chapterObj.title}** padhenge. 
        *Details: ${chapterObj.description}* 
        Is chapter ke baare me koi bhi question puchiye!`
      };
      
      saveChatHistory([...messages, systemNotice]);
      
    } catch (error) {
      console.error("Error switching chapters:", error.message);
    }
  };

  // 5. Handle creating a new course/subject dynamically
  const handleCreateSubject = async (newSubjectName, preFetchedSyllabusData = null) => {
    if (!userId) return;

    if (preFetchedSyllabusData) {
      const exists = subjects.some(s => s.toLowerCase() === preFetchedSyllabusData.subject.toLowerCase());
      if (!exists) {
        setSubjects(prev => [...prev, preFetchedSyllabusData.subject]);
      }
      setCurrentSubject(preFetchedSyllabusData.subject);
      localStorage.removeItem(`chat_history_${userId}_${preFetchedSyllabusData.subject}`);
      setMessages([]);
      setProfileData({
        subject: preFetchedSyllabusData.subject,
        learningStyle: preFetchedSyllabusData.learningStyle,
        topics: [],
        weakAreas: [],
        activeChapterId: preFetchedSyllabusData.activeChapterId,
        syllabus: preFetchedSyllabusData.syllabus
      });
      return;
    }

    // Prevent duplicate entries (case-insensitive check)
    const exists = subjects.some(s => s.toLowerCase() === newSubjectName.toLowerCase());
    if (exists) {
      alert("This course is already available in your subjects list!");
      setCurrentSubject(subjects.find(s => s.toLowerCase() === newSubjectName.toLowerCase()));
      navigate("/workspace");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/profile/course`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ subject: newSubjectName })
      });

      if (!response.ok) throw new Error("Failed to generate course dynamic syllabus");
      const data = await response.json();

      // Add to sidebar list
      setSubjects(prev => [...prev, data.subject]);
      
      // Select the new subject
      setCurrentSubject(data.subject);
      
      // Reset chat history for the new subject
      localStorage.removeItem(`chat_history_${userId}_${data.subject}`);
      setMessages([]);
      
      // Update profileData
      setProfileData({
        subject: data.subject,
        learningStyle: data.learningStyle,
        topics: [],
        weakAreas: [],
        activeChapterId: data.activeChapterId,
        syllabus: data.syllabus
      });

      navigate("/workspace");
      alert(`Your new course "${data.subject}" has been dynamically generated with a standard 5-chapter roadmap!`);

    } catch (error) {
      console.error("Error generating new dynamic course:", error.message);
      alert("Failed to generate dynamic syllabus course. Make sure the API server is responsive.");
    } finally {
      setIsLoading(false);
    }
  };

  // 6. Handle progress reset
  const handleResetProgress = async () => {
    if (!userId) return;
    if (!window.confirm(`Are you sure you want to reset your progress for ${currentSubject} to zero?`)) {
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/chat/reset`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          subject: currentSubject
        })
      });

      if (!response.ok) throw new Error("Failed to reset");

      // Clear states & LocalStorage
      saveChatHistory([]);
      fetchProfile();
      alert(`Progress reset complete for ${currentSubject}. Let's start fresh!`);
    } catch (error) {
      console.error("Error resetting stats:", error.message);
    }
  };

  // 7. Login / Logout managers
  const handleLogin = (jwtToken, username) => {
    setToken(jwtToken);
    setUserId(username);
    localStorage.setItem("active_student", username);
    localStorage.setItem("active_student_token", jwtToken);
    navigate("/workspace");
  };

  const handleLogout = () => {
    localStorage.removeItem("active_student");
    localStorage.removeItem("active_student_token");
    setUserId("");
    setToken("");
    navigate("/");
  };

  // Routing View Selector
  return (
    <Routes>
      {/* Landing / Login route */}
      <Route 
        path="/" 
        element={
          userId ? (
            <Navigate to="/workspace" replace />
          ) : (
            <LandingPage onLogin={handleLogin} activeUser={userId} />
          )
        } 
      />

      {/* Main Workspace (Sidebar + ChatWindow + Dashboard) */}
      <Route 
        path="/workspace" 
        element={
          userId ? (
            <div className="app-container">
              {/* Mobile drawer backdrop clicker */}
              {isSidebarOpen && (
                <div className="sidebar-backdrop" onClick={() => setIsSidebarOpen(false)} />
              )}

              {/* Sidebar for Navigation & Preferences */}
              <Sidebar
                userId={userId}
                token={token}
                subjects={subjects}
                currentSubject={currentSubject}
                setCurrentSubject={(sub) => {
                  setCurrentSubject(sub);
                  setIsSidebarOpen(false); // Auto-close drawer on mobile subject switch
                }}
                learningStyle={profileData.learningStyle}
                weakAreas={profileData.weakAreas}
                onStyleChange={handleStyleChange}
                onCreateSubject={handleCreateSubject}
                isOpen={isSidebarOpen}
                onLogout={handleLogout}
              />

              {/* Main Workspace split into Chat & Dashboard */}
              <div className="main-workspace">
                {/* Mobile Tabs Switcher */}
                <div className="mobile-tabs">
                  <button 
                    className={`mobile-tab-btn ${activeMobileTab === "chat" ? "active" : ""}`}
                    onClick={() => setActiveMobileTab("chat")}
                  >
                    Chat Tutor
                  </button>
                  <button 
                    className={`mobile-tab-btn ${activeMobileTab === "roadmap" ? "active" : ""}`}
                    onClick={() => setActiveMobileTab("roadmap")}
                  >
                    Roadmap Tree
                  </button>
                </div>

                <ChatWindow
                  currentSubject={currentSubject}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  onResetProgress={handleResetProgress}
                  isLoading={isLoading}
                  onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                  className={activeMobileTab !== "chat" ? "mobile-hidden" : ""}
                />
                
                <Dashboard 
                  profileData={profileData} 
                  onSelectChapter={handleSelectChapter}
                  onTopicSelect={handleTopicSelect}
                  isLoadingTopic={loadingTopicName}
                  className={activeMobileTab !== "roadmap" ? "mobile-hidden" : ""}
                />
              </div>
            </div>
          ) : (
            <Navigate to="/" replace />
          )
        } 
      />

      {/* Courses Explorer */}
      <Route 
        path="/explorer" 
        element={
          userId ? (
            <CoursesExplorer
              userId={userId}
              token={token}
              subjects={subjects}
              onSelectSubject={(sub) => {
                setCurrentSubject(sub);
                navigate("/workspace");
              }}
            />
          ) : (
            <Navigate to="/" replace />
          )
        } 
      />

      {/* About Page */}
      <Route 
        path="/about" 
        element={<AboutPage />} 
      />

      {/* Redirect wildcards back to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
