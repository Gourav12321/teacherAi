# 🎓 Teacher.AI — Your Personal AI Tutor with Permanent Memory

Teacher.AI is a highly advanced, responsive web application designed for self-directed learners who demand structure, persistence, and personalized guidance. It functions as an adaptive, state-driven academic mentor that generates dynamic learning roadmaps, conducts interactive concept verifications, and tracks user mastery across subjects.

---

## 🌟 Key Features

### 1. 🗂️ Dynamic 5-Chapter Structured Roadmaps
*   **Dynamic Course Generation**: Instantly build structured roadmaps for any custom subject (e.g., *React.js*, *Python*, *Quantum Physics*).
*   **Chapter Syllabi**: Each chapter includes estimated durations, learning outcomes, concept difficulties, and core topic cards.
*   **Gated Progression**: Locks future chapters until all topics in the active chapter are assessed and mastered (score $\ge 70\%$).

### 2. 🤖 Interactive State-Machine Teaching Flow
The tutor guides students through a structured learning process utilizing a robust state machine:
$$\text{Topic Teaching} \longrightarrow \text{Understanding Verification} \longrightarrow \text{Evaluation} \longrightarrow \text{Assessment} \longrightarrow \text{Grading}$$
*   **Verifying Phase**: Prompts students to explain the concepts back in their own words.
*   **Assessment Phase**: Dynamically generates multi-format tests (MCQs, coding tasks, fill-in-the-blanks, output predictions).
*   **Grading Phase**: Evaluates response criteria, calculates scores, and decides whether to unlock the next concept or offer a tailored retry.

### 3. 📄 Study Material RAG Uploader (PDF, TXT, MD)
*   **Document Parsing**: Upload textbooks or slides directly to the tutor (processed on-the-fly using `pdf-parse`).
*   **Semantic RAG Storage**: Chunks and indexes document text into vector memories to prioritize custom textbook contexts during lessons.
*   **Fail-Safe Cosine Retrieval**: Features an embedded mathematical cosine similarity engine to query materials locally if vector containers are unavailable.
*   **Sequence Indexing**: Prioritizes sequential text parsing for beginner cues (e.g., asking for the "first page").

### 4. 🔒 Professional JWT Authentication
*   **Secure Sign In / Sign Up**: Standardized account creation with hashed passwords (`bcrypt` salting).
*   **Session Authorization**: Uses JSON Web Tokens (JWT) inside authorization headers for all profile, chat, and uploader fetches.
*   **Offline Fallback Auth**: Automatically issues mock guest tokens if the Atlas cloud is offline.

### 5. 🔌 Hybrid LLM Routing & Database Resilience
*   **API Router**: Tries the Google Gemini API (`gemini-2.5-flash`) for cloud performance, falling back to local Ollama (`qwen2.5-coder`) if offline or rate-limited.
*   **Local-First Database Fallback**: Automatically falls back to local file storage (`profiles_backup.json` and `memories_backup.json`) if MongoDB Atlas or ChromaDB goes offline, ensuring progress is never lost.

---

## 🏗️ Project Architecture & Tech Stack

### Frontend (`/frontend`)
*   **Framework**: React, Vite, React Router DOM (SPA Routing).
*   **Styling**: Modern Vanilla CSS, responsive layouts, glassmorphism, and dark theme.
*   **Animations**: Smooth timeline micro-interactions powered by GSAP.

### Backend (`/backend`)
*   **Runtime**: Node.js, Express.
*   **Database & ORM**: MongoDB, Mongoose, ChromaDB.
*   **AI Integration**: Google Generative AI (Gemini SDK), Ollama API clients.

---

## 🛠️ Local Installation & Setup

### Prerequisites
*   Node.js (v18 or higher)
*   MongoDB (Atlas Cloud Connection or local instance)
*   Google Gemini API Key (optional, for fast cloud routing)

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file inside `/backend` with the following variables:
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/teacher_ai
   GEMINI_API_KEY=AIzaSy...
   GEMINI_MODEL=gemini-2.5-flash
   OLLAMA_URL=http://localhost:11434
   OLLAMA_MODEL=qwen2.5-coder:3b
   ```
4. Start the server:
   ```bash
   npm start
   ```

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file inside `/frontend`:
   ```env
   VITE_BACKEND_URL=http://localhost:5000/api
   ```
4. Launch the Vite dev server:
   ```bash
   npm run dev
   ```
5. Open your browser at **`http://localhost:5173`**!

---

## ☁️ Standalone Deployment (Vercel)

The project has been configured for independent serverless hosting on Vercel:

*   **Backend Deployment**:
    *   Deploys on a separate serverless project (`personal-teacher-backend`).
    *   Exposes endpoints under `https://<backend-domain>.vercel.app`.
    *   Includes CORS headers for secure frontend calls.
*   **Frontend Deployment**:
    *   Deploys on `frontend` or a custom frontend project.
    *   Resolves client-side React Router refreshes (e.g. `/workspace`, `/explorer`) back to `/index.html` using clean `vercel.json` rewrites.
