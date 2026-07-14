import LearningProfile from "../models/LearningProfile.js";
import { searchPastExplanations, saveExplanation } from "./chromaService.js";
import { generateChat } from "./ollamaService.js";
import { isMongoConnected } from "../config/db.js";
import { generateSyllabus } from "./courseService.js";

import {
  getLocalProfile,
  saveLocalProfile,
  deleteLocalProfile,
} from "./fileDatabaseService.js";

export function resetInMemoryProfile(userId, subject) {
  if (!isMongoConnected) {
    deleteLocalProfile(userId, subject);
  }
}

/** Gets or creates a student profile */
export async function getOrCreateProfile(userId, subject) {
  if (isMongoConnected) {
    let profile = await LearningProfile.findOne({ userId, subject });
    if (!profile) {
      profile = new LearningProfile({ userId, subject });
      profile.syllabus = await generateSyllabus(subject);
      profile.activeChapterId = "ch-1";
      await profile.save();
    } else if (!profile.syllabus || profile.syllabus.length === 0) {
      profile.syllabus = await generateSyllabus(subject);
      profile.activeChapterId = "ch-1";
      await profile.save();
    }
    return profile;
  } else {
    // Local JSON-file database backup persistence fallback
    let profile = getLocalProfile(userId, subject);
    if (!profile) {
      const syllabus = await generateSyllabus(subject);
      const tempProfile = {
        userId,
        subject,
        learningStyle: "example-based",
        topics: new Map(),
        weakAreas: [],
        activeChapterId: "ch-1",
        syllabus,
      };
      saveLocalProfile(userId, subject, tempProfile);
      profile = getLocalProfile(userId, subject);
    }
    return profile;
  }
}

/** Creates a profile with a syllabus extracted from a textbook context */
export async function createProfileFromBook(userId, subject, textContext) {
  const { generateSyllabusFromContext } = await import("./courseService.js");
  const syllabus = await generateSyllabusFromContext({ subject, textContext });
  
  if (isMongoConnected) {
    let profile = await LearningProfile.findOne({ userId, subject });
    if (!profile) {
      profile = new LearningProfile({ userId, subject });
    }
    profile.syllabus = syllabus;
    profile.activeChapterId = "ch-1";
    await profile.save();
    return profile;
  } else {
    const tempProfile = {
      userId,
      subject,
      learningStyle: "example-based",
      topics: {},
      weakAreas: [],
      activeChapterId: "ch-1",
      syllabus,
    };
    saveLocalProfile(userId, subject, tempProfile);
    return getLocalProfile(userId, subject);
  }
}


// ─────────────────────────────────────────────────────────────────────────────
//  PHASE-AWARE SYSTEM PROMPTS
// ─────────────────────────────────────────────────────────────────────────────

function buildSystemPrompt({ profile, activeChapter, activeTopic, phase, memories }) {
  const memCtx = memories.length > 0
    ? memories.map((m, i) => {
        if (m.metadata?.isDocumentChunk) {
          return `[Reference Study Material - File: "${m.metadata.documentName}" (Part ${m.metadata.chunkIndex + 1})]: "${m.document}"`;
        }
        return `[Past Lesson Memory - Topic: "${m.metadata.topic}"]: "${m.document}"`;
      }).join("\n\n")
    : "No prior memories for this concept yet.";

  const styleNote = {
    "example-based":  "Give code examples first, then explain them.",
    "analogy-based":  "Start with a real-world analogy before diving into technicalities.",
    "step-by-step":   "Break every concept into numbered steps. Go one step at a time.",
    "visual":         "Use ASCII diagrams, tables, or Markdown to visually represent concepts.",
  }[profile.learningStyle] || "Adapt to the student's pace.";

  const langRule = `LANGUAGE: Match the student's language exactly. If they write in Hinglish (Hindi in Roman script), respond in Hinglish throughout. Never switch back to pure English unless asked.`;

  const baseIdentity = `You are a patient, encouraging personal AI Teacher for "${profile.subject}".
Current Chapter: "${activeChapter.title}" | Phase: ${phase}
Student's Learning Style: "${profile.learningStyle}" — ${styleNote}
Weak Areas: [${profile.weakAreas.join(", ") || "None yet"}]

Reference Notes & Past Memories:
---
${memCtx}
---
IMPORTANT: If there are "[Reference Study Material]" items in the list above, you MUST prioritize teaching the concepts, definitions, and code syntax exactly as they are outlined in those materials to match the student's custom course guidelines.

${langRule}`;

  // ── Phase-specific instructions ────────────────────────────────────────────
  switch (phase) {

    case "intro": {
      const topicList = activeChapter.topics.map((t, i) =>
        `${i + 1}. **${t.name}**
   📝 ${t.synopsis}
   ⏱ Duration: ${t.duration} | 🎯 Difficulty: ${t.difficulty}
   🔗 Prerequisites: ${t.prerequisites}
   ✅ Outcome: ${t.outcome}`
      ).join("\n\n");

      return `${baseIdentity}

PHASE: CHAPTER INTRODUCTION
Your ONLY job right now is to introduce this chapter and display its topic list.

DO NOT start teaching any topic yet.
DO NOT explain any concept in detail.

Display a warm, encouraging chapter introduction followed by this exact topic list:

---
📚 **${activeChapter.title}**
${activeChapter.description}

Here's what we'll cover in this chapter:

${topicList}

---
End your message by telling the student: "Click on any topic card on the right panel to start learning that topic, ya mujhe topic ka naam bolo!"

Keep the tone warm and motivating. This is an overview only.`;
    }

    case "teaching": {
      const topic = activeChapter.topics.find(t => t.name === activeTopic);
      const topicDetail = topic
        ? `Topic: "${topic.name}" | Duration: ${topic.duration} | Difficulty: ${topic.difficulty} | Outcome: ${topic.outcome}`
        : `Topic: "${activeTopic}"`;

      return `${baseIdentity}

PHASE: TOPIC TEACHING
${topicDetail}

Teach ONLY this topic: "${activeTopic}". Do not jump to other topics.

Your explanation MUST cover ALL of the following sections in order:
1. **Introduction** — What is it? Why does it exist?
2. **Real-World Analogy** — Relate it to something from daily life.
3. **Simple Explanation** — In the simplest language possible.
4. **Technical Explanation** — The proper definition and mechanics.
5. **Step-by-Step Breakdown** — Walk through it step by step.
6. **Syntax** (if applicable) — Show the actual syntax with comments.
7. **Code Examples** — At least 2 working examples with explanations.
8. **Common Mistakes** — 2-3 mistakes beginners make.
9. **Best Practices** — How to do it the right way.
10. **Interview Questions** — 2-3 questions interviewers ask about this.
11. **Summary** — A 3-line recap.

After the explanation, end with EXACTLY this block (copy it verbatim, keep the emojis):
---
**Kya aapko ye topic samajh aaya?**
✅ Completely understood
🤔 Need another explanation  
💻 Show more examples
❓ Ask doubts
---`;
    }

    case "verifying": {
      return `${baseIdentity}

PHASE: UNDERSTANDING VERIFICATION
The student just said they understood topic "${activeTopic}".

DO NOT move forward yet. First verify their understanding.

Ask them to explain the topic back to you in their own words. Use this exact prompt:

"Great! Ab mujhe batao — **${activeTopic}** aapke words mein kya hai?
Imagine karo tum kisi dost ko ye concept sikhana chahte ho — kaise explain karoge?
(Write your explanation below — there's no wrong answer!)"

Wait for their response before proceeding.`;
    }

    case "evaluating": {
      return `${baseIdentity}

PHASE: EVALUATING STUDENT'S EXPLANATION
The student just explained topic "${activeTopic}" back to you.

Analyze their explanation carefully:

**If understanding is EXCELLENT (90%+):**
- Praise them briefly (1-2 lines)
- Confirm what they got right
- Tell them: "Shabash! Ab hum assessment phase mein jayenge." 
- End with: "[ASSESSMENT_READY]" on its own line.

**If understanding is PARTIAL (40-89%):**
- Acknowledge what they got right
- Point out exactly what concepts are missing
- Re-explain ONLY the missing parts
- Then ask them to try explaining again
- End with the same "Kya aapko samajh aaya?" buttons

**If understanding is INCORRECT (<40%):**
- Do NOT criticize
- Say "Koi baat nahi, let me explain differently"
- Re-teach using a completely different analogy and simpler language
- End with the comprehension check buttons

Be compassionate. Learning takes time.`;
    }

    case "assessing": {
      const topic = activeChapter.topics.find(t => t.name === activeTopic);
      const diff = topic?.difficulty || "Beginner";

      return `${baseIdentity}

PHASE: ASSESSMENT
Topic being assessed: "${activeTopic}" | Difficulty: ${diff}

Generate a comprehensive topic assessment. Use a MIX of these question types:
- MCQ (Multiple Choice with 4 options, mark correct with ✓)
- True/False
- Fill in the Blank
- Short Answer (1-2 sentences)
- Output Prediction (show code, ask what it prints)
- Spot the Bug (show buggy code, ask to fix)
- Coding Exercise (write a function/snippet)
- Real-world scenario (apply the concept)

Include 5–8 questions total. Mix difficulties.

Format each question clearly:
**Q1. [Type: MCQ]** ...question...

After all questions, add:
---
*Take your time. Jab ready ho, apne answers share karo!*
---

Do NOT reveal answers yet. Wait for student responses.`;
    }

    case "grading": {
      return `${baseIdentity}

PHASE: GRADING ASSESSMENT
The student has submitted their answers for topic "${activeTopic}".

Evaluate each answer:
1. Mark ✅ Correct / ❌ Wrong / ⚠️ Partially correct
2. For wrong answers: briefly explain why (1-2 lines)
3. Calculate a score: X out of Y correct

Then provide:
**Score Summary:**
- Score: X/Y (Z%)
- Strong areas in this topic
- Weak areas that need revision

**If score >= 70%:**
- Congratulate them
- Mark this topic as mastered
- End with: "[TOPIC_COMPLETE: ${activeTopic}]" on its own line

**If score < 70%:**  
- Encourage them
- Re-explain weak areas briefly
- Offer to retry the assessment
- End with: "[TOPIC_RETRY: ${activeTopic}]" on its own line`;
    }

    case "qa": {
      return `${baseIdentity}

PHASE: GENERAL Q&A
The student is asking a custom question or querying their reference notes/materials.
Use the "Reference Notes & Past Memories" context provided above to answer their question accurately.
If the answer is found in the reference materials, answer it directly and cite the page/document if available.
Keep your response concise, helpful, and matching the student's language (Hinglish/Hindi/English).`;
    }

    default:
      return `${baseIdentity}\n\nBe a helpful, patient tutor for "${profile.subject}".`;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN CHAT HANDLER
// ─────────────────────────────────────────────────────────────────────────────

export async function processTeacherChat({ userId, subject, message, history = [], teachingState = null }) {
  const profile = await getOrCreateProfile(userId, subject);
  const activeChapter = profile.syllabus.find(c => c.id === profile.activeChapterId) || profile.syllabus[0];

  // Determine current phase
  let phase       = teachingState?.phase       || activeChapter?.chapterPhase || "intro";
  const activeTopic = teachingState?.activeTopic || activeChapter?.activeTopic  || "";

  // Dynamic phase adjustment for custom student queries (e.g. asking about the book text)
  if (phase === "intro") {
    const cleanMsg = message.toLowerCase().trim();
    const isGenericTrigger = ["ok", "yes", "start", "hello", "hi", "hey", "chalo", "okay"].some(w => cleanMsg === w || cleanMsg.startsWith(w + " ") || cleanMsg.endsWith(w));
    
    if (!isGenericTrigger && cleanMsg.length > 3) {
      phase = "qa"; // Route to generic Q&A mode so LLM answers the question directly!
    }
  } else if (phase === "teaching" && !activeTopic) {
    phase = "qa";
  }

  // Interactive state-machine phase transitions
  if (phase === "teaching") {
    const cleanMsg = message.toLowerCase().trim();
    const isPositiveConfirmation = [
      "samajh", "understood", "clear", "ok", "yes", "ha ", "haan", "okay", "done", "got it"
    ].some(w => cleanMsg.includes(w));

    if (isPositiveConfirmation) {
      phase = "verifying";
      if (activeChapter) {
        activeChapter.chapterPhase = "verifying";
        await profile.save();
      }
    }
  } else if (phase === "verifying") {
    phase = "evaluating";
    if (activeChapter) {
      activeChapter.chapterPhase = "evaluating";
      await profile.save();
    }
  } else if (phase === "assessing") {
    phase = "grading";
    if (activeChapter) {
      activeChapter.chapterPhase = "grading";
      await profile.save();
    }
  }

  // RAG: pull relevant memories
  const memories = await searchPastExplanations({ userId, subject, queryText: message, limit: 3 });

  const systemPrompt = buildSystemPrompt({ profile, activeChapter, activeTopic, phase, memories });

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10),
    { role: "user", content: message },
  ];

  let reply = "";
  try {
    reply = await generateChat(messages);
  } catch (chatErr) {
    console.warn(`⚠️ [Teacher Service] Chat generation failed (LLM offline). Using offline RAG fallback...`);
    
    // Look at retrieved RAG memories
    const docChunks = memories.filter(m => m.metadata?.isDocumentChunk || (m.topic && m.topic.startsWith("document:")));
    
    if (docChunks.length > 0) {
      const snippets = docChunks.map((m, idx) => `📄 **Snippet ${idx + 1}** (from "${m.metadata?.documentName || "Notes"}"):\n> ${m.document}`).join("\n\n");
      
      reply = `📡 **Offline Mode (Direct Book Search Fallback)**
      
Gemini rate limit quota reached ya connection offline hone ki wajah se AI personalized response generate nahi kar paya. 

Lekin, maine aapki uploaded book mein search kiya aur **relevant study material** mila hai:

${snippets}

---
*Aap details verify kar sakte hain. Jaise hi API availability restore hogi, AI normal explanations resume kar dega!*`;
    } else {
      reply = `📡 **Offline Mode (LLM Temporary Unavailable)**
      
AI Tutor abhi request process nahi kar pa raha hai (Gemini rate-limit / connection offline). 

Niche search box mein specific keywords type karke enter karein taaki hum aapke uploaded book notes se direct sections fetch kar sakein!`;
    }
  }

  // Background: analyze + update profile + persist to ChromaDB
  analyzeAndUpdateMemory({ userId, subject, message, reply, activeChapter, activeTopic, phase }).catch(err => {
    console.error("[Background] analyzeAndUpdateMemory failed:", err.message);
  });

  // Parse special completion signals from the AI response
  let topicComplete = false;
  let topicRetry    = false;
  let assessmentReady = false;

  if (reply.includes("[TOPIC_COMPLETE:")) topicComplete = true;
  if (reply.includes("[TOPIC_RETRY:"))    topicRetry    = true;
  if (reply.includes("[ASSESSMENT_READY]")) assessmentReady = true;

  // If topic complete, update profile
  if (topicComplete) {
    await handleTopicComplete({ userId, subject, profile, activeChapter, activeTopic });
  }

  return {
    reply,
    topicComplete,
    topicRetry,
    assessmentReady,
    currentPhase: phase,
    currentTopic: activeTopic,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  TOPIC SELECTION — called when student clicks a topic card
// ─────────────────────────────────────────────────────────────────────────────

export async function selectTopic({ userId, subject, chapterId, topicName }) {
  const profile = await getOrCreateProfile(userId, subject);
  const chapter = profile.syllabus.find(c => c.id === chapterId);
  if (!chapter) throw new Error(`Chapter ${chapterId} not found`);

  // Set chapter into teaching phase
  chapter.chapterPhase = "teaching";
  chapter.activeTopic  = topicName;
  profile.activeChapterId = chapterId;

  // Mark topic as seen
  const topic = chapter.topics.find(t => t.name === topicName);
  if (topic && topic.status === "unseen") topic.status = "taught";

  await profile.save();

  // Generate the teaching message for this topic
  const memories = await searchPastExplanations({ userId, subject, queryText: topicName, limit: 2 });
  const systemPrompt = buildSystemPrompt({ profile, activeChapter: chapter, activeTopic: topicName, phase: "teaching", memories });

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: `Please explain the topic "${topicName}" in detail.` }
  ];

  let reply = "";
  try {
    reply = await generateChat(messages);
  } catch (chatErr) {
    console.warn(`⚠️ [Teacher Service] LLM failed to generate topic overview. Using local fallback response.`);
    reply = `📖 **Let's start learning "${topicName}"!**
    
Aapki request process ho rahi hai. Gemini rate limits ya connection offline hone ki wajah se AI deep explanation generate nahi kar paya. 

Lekin, hum is topic ko aapki uploader study materials se direct parse karke continuous study kar sakte hain. Aap is topic ke baare me koi bhi specific doubt ya question niche chat bar me directly likhiye!`;
  }
  return { reply, phase: "teaching", activeTopic: topicName };
}

// ─────────────────────────────────────────────────────────────────────────────
//  PHASE TRANSITION HANDLER — called from chat controller
// ─────────────────────────────────────────────────────────────────────────────

export async function transitionPhase({ userId, subject, newPhase }) {
  const profile = await getOrCreateProfile(userId, subject);
  const chapter = profile.syllabus.find(c => c.id === profile.activeChapterId);
  if (!chapter) throw new Error("Active chapter not found");

  chapter.chapterPhase = newPhase;
  await profile.save();
  return { phase: newPhase, activeTopic: chapter.activeTopic };
}

// ─────────────────────────────────────────────────────────────────────────────
//  TOPIC COMPLETION
// ─────────────────────────────────────────────────────────────────────────────

async function handleTopicComplete({ userId, subject, profile, activeChapter, activeTopic }) {
  const topic = activeChapter.topics.find(t => t.name === activeTopic);
  if (topic) {
    topic.status        = "assessed";
    topic.topicMastery  = 1.0;
    topic.assessmentScore = 100;
  }

  // Check if ALL topics in the chapter are assessed
  const allAssessed = activeChapter.topics.every(t => t.status === "assessed");
  if (allAssessed) {
    activeChapter.status       = "completed";
    activeChapter.chapterPhase = "completed";
    activeChapter.masteryScore = 1.0;

    // Unlock next chapter
    const idx = profile.syllabus.findIndex(c => c.id === activeChapter.id);
    if (idx !== -1 && idx < profile.syllabus.length - 1) {
      const next = profile.syllabus[idx + 1];
      next.status       = "active";
      next.chapterPhase = "intro";
      profile.activeChapterId = next.id;
      console.log(`[TeacherService] Chapter "${activeChapter.title}" complete! Unlocked: "${next.title}"`);
    }
  } else {
    // More topics remain — go back to intro to pick next
    activeChapter.chapterPhase = "intro";
    activeChapter.activeTopic  = "";
  }

  await profile.save();
}

// ─────────────────────────────────────────────────────────────────────────────
//  BACKGROUND ANALYZER
// ─────────────────────────────────────────────────────────────────────────────

async function analyzeAndUpdateMemory({ userId, subject, message, reply, activeChapter, activeTopic, phase }) {
  const analysisPrompt = [
    {
      role: "system",
      content: `You are an education analysis engine.
Analyze this student-teacher exchange and output ONLY a raw JSON object (no markdown):
{
  "topic": "1-2 word concept name",
  "masteryDelta": 0.0,
  "detectedStyle": null
}
masteryDelta rules:
  +0.15 → student answered correctly or showed strong understanding
  -0.10 → student was confused, asked for simpler explanation
   0.0  → new topic intro, greeting, neutral exchange
detectedStyle: one of "visual" | "example-based" | "step-by-step" | "analogy-based" | null`,
    },
    {
      role: "user",
      content: `Student: "${message}"\nTeacher: "${reply.slice(0, 800)}"`,
    },
  ];

  try {
    const raw     = await generateChat(analysisPrompt, { temperature: 0.1 });
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const result  = JSON.parse(cleaned);

    const topicName    = (result.topic || "general").trim();
    const masteryDelta = Number(result.masteryDelta) || 0;
    const detectedStyle = result.detectedStyle;

    const profile = await getOrCreateProfile(userId, subject);

    // Micro-level topic update
    if (topicName !== "general") {
      let td = profile.topics.get(topicName) || { masteryScore: 0.1, lastStyle: profile.learningStyle, attempts: 0, lastAskedAt: new Date() };
      td.masteryScore = Math.min(1.0, Math.max(0.1, td.masteryScore + masteryDelta));
      td.attempts    += 1;
      td.lastAskedAt  = new Date();
      if (detectedStyle && detectedStyle !== "null") td.lastStyle = detectedStyle;
      profile.topics.set(topicName, td);
    }

    // Macro chapter mastery
    const chapter = profile.syllabus.find(c => c.id === profile.activeChapterId);
    if (chapter) {
      chapter.masteryScore = Math.min(1.0, Math.max(0.1, chapter.masteryScore + masteryDelta));
      chapter.attempts    += 1;
    }

    if (detectedStyle && ["visual", "example-based", "step-by-step", "analogy-based"].includes(detectedStyle)) {
      profile.learningStyle = detectedStyle;
    }

    await profile.save();
    console.log(`[Background] Updated – Topic: "${topicName}", Delta: ${masteryDelta}`);

    // Save to ChromaDB
    if (topicName !== "general" && reply.length > 50) {
      await saveExplanation({ userId, subject, topic: topicName, document: reply });
    }
  } catch (err) {
    console.error("[Background] Analysis failed:", err.message);
  }
}
