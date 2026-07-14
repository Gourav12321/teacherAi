import fs from "fs";
import path from "path";

const DATA_DIR = process.env.VERCEL 
  ? path.join("/tmp", "data") 
  : path.resolve("data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles_backup.json");
const MEMORIES_FILE = path.join(DATA_DIR, "memories_backup.json");

// Ensure data directory exists
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn("[FileDB] Failed to create data directory:", err.message);
}

// In-memory cache loaded from files
let cachedProfiles = {};
let cachedMemories = [];

// Initialize databases
try {
  if (fs.existsSync(PROFILES_FILE)) {
    const raw = fs.readFileSync(PROFILES_FILE, "utf-8");
    cachedProfiles = JSON.parse(raw || "{}");
  }
} catch (err) {
  console.error("[FileDB] Error reading profiles file:", err.message);
}

try {
  if (fs.existsSync(MEMORIES_FILE)) {
    const raw = fs.readFileSync(MEMORIES_FILE, "utf-8");
    cachedMemories = JSON.parse(raw || "[]");
  }
} catch (err) {
  console.error("[FileDB] Error reading memories file:", err.message);
}

// Helper to save profiles to disk
function saveProfilesToDisk() {
  try {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(cachedProfiles, null, 2), "utf-8");
  } catch (err) {
    console.error("[FileDB] Failed to save profiles to disk:", err.message);
  }
}

// Helper to save memories to disk
function saveMemoriesToDisk() {
  try {
    fs.writeFileSync(MEMORIES_FILE, JSON.stringify(cachedMemories, null, 2), "utf-8");
  } catch (err) {
    console.error("[FileDB] Failed to save memories to disk:", err.message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  LEARNING PROFILES PERSISTENCE
// ─────────────────────────────────────────────────────────────────────────────

export function getLocalProfile(userId, subject) {
  const key = `${userId}_${subject}`;
  const data = cachedProfiles[key];

  if (!data) return null;

  // Convert topics plain object to Map for schema compatibility
  const topicsMap = new Map();
  if (data.topics) {
    Object.entries(data.topics).forEach(([k, v]) => {
      topicsMap.set(k, v);
    });
  }

  return {
    userId:          data.userId,
    subject:         data.subject,
    learningStyle:   data.learningStyle || "example-based",
    topics:          topicsMap,
    weakAreas:       data.weakAreas || [],
    activeChapterId: data.activeChapterId || "ch-1",
    syllabus:        data.syllabus || [],
    save: async function () {
      // Rebuild weakAreas
      const weak = [];
      const topicsObj = {};
      for (const [topicName, topicData] of this.topics.entries()) {
        if (topicData.masteryScore < 0.4) {
          weak.push(topicName);
        }
        topicsObj[topicName] = topicData;
      }
      this.weakAreas = weak;

      // Update cache
      cachedProfiles[key] = {
        userId:          this.userId,
        subject:         this.subject,
        learningStyle:   this.learningStyle,
        topics:          topicsObj,
        weakAreas:       this.weakAreas,
        activeChapterId: this.activeChapterId,
        syllabus:        this.syllabus,
      };

      saveProfilesToDisk();
      console.log(`[FileDB] Profile saved successfully to local file for ${userId} (${subject})`);
      return this;
    }
  };
}

export function saveLocalProfile(userId, subject, profileObject) {
  const key = `${userId}_${subject}`;
  const topicsObj = {};
  if (profileObject.topics instanceof Map) {
    for (const [k, v] of profileObject.topics.entries()) {
      topicsObj[k] = v;
    }
  } else {
    Object.assign(topicsObj, profileObject.topics);
  }

  cachedProfiles[key] = {
    userId:          profileObject.userId,
    subject:         profileObject.subject,
    learningStyle:   profileObject.learningStyle,
    topics:          topicsObj,
    weakAreas:       profileObject.weakAreas || [],
    activeChapterId: profileObject.activeChapterId,
    syllabus:        profileObject.syllabus,
  };

  saveProfilesToDisk();
}

export function deleteLocalProfile(userId, subject) {
  const key = `${userId}_${subject}`;
  if (cachedProfiles[key]) {
    delete cachedProfiles[key];
    saveProfilesToDisk();
    return true;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
//  CHROMADB FALLBACK (LOCAL VECTOR MEMORY)
// ─────────────────────────────────────────────────────────────────────────────

function dotProduct(vecA, vecB) {
  return vecA.reduce((sum, val, i) => sum + val * (vecB[i] || 0), 0);
}

function magnitude(vec) {
  return Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
}

function cosineSimilarity(vecA, vecB) {
  const magA = magnitude(vecA);
  const magB = magnitude(vecB);
  if (magA === 0 || magB === 0) return 0;
  return dotProduct(vecA, vecB) / (magA * magB);
}

export async function addLocalMemory({ id, embedding, document, metadata }) {
  cachedMemories.push({
    id,
    embedding,
    document,
    userId:          metadata.userId,
    subject:         metadata.subject,
    topic:           metadata.topic,
    timestamp:       metadata.timestamp || Date.now(),
    isDocumentChunk: metadata.isDocumentChunk || false,
    documentName:    metadata.documentName || "",
  });

  saveMemoriesToDisk();
  console.log(`[FileDB/Vector] Added memory to backup JSON. Total memories: ${cachedMemories.length}`);
}

export async function addLocalMemoriesBulk(memoriesList) {
  memoriesList.forEach(m => {
    cachedMemories.push({
      id:              m.id,
      embedding:       m.embedding,
      document:        m.document,
      userId:          m.metadata.userId,
      subject:         m.metadata.subject,
      topic:           m.metadata.topic,
      timestamp:       m.metadata.timestamp || Date.now(),
      isDocumentChunk: m.metadata.isDocumentChunk || false,
      documentName:    m.metadata.documentName || "",
    });
  });

  saveMemoriesToDisk();
  console.log(`[FileDB/Vector] Bulk added ${memoriesList.length} memories. Total memories: ${cachedMemories.length}`);
}

function wordOverlapSimilarity(textA, textB) {
  const wordsA = new Set((textA || "").toLowerCase().match(/\w+/g) || []);
  const wordsB = new Set((textB || "").toLowerCase().match(/\w+/g) || []);
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  
  let intersection = 0;
  wordsA.forEach(w => {
    if (wordsB.has(w)) intersection++;
  });
  
  return intersection / (wordsA.size + wordsB.size - intersection);
}

export async function queryLocalMemories({ queryEmbedding, queryText, nResults = 3, userId, subject }) {
  // Filter by userId and subject
  const filtered = cachedMemories.filter(m => {
    const userMatch = !userId || m.userId === userId;
    const subMatch  = !subject || m.subject === subject;
    return userMatch && subMatch;
  });

  // Heuristic: If student is asking for the "first" or "beginning" of the book/questions, prioritize chunkIndex 0, 1, 2...
  const cleanQuery = (queryText || "").toLowerCase();
  const isFirstQuery = cleanQuery.includes("pehla") || cleanQuery.includes("first") || cleanQuery.includes("start") || cleanQuery.includes("beginning") || cleanQuery.includes("shuru") || cleanQuery.includes("book ka");

  if (isFirstQuery) {
    const docChunks = filtered.filter(m => m.metadata?.isDocumentChunk || (m.topic && m.topic.startsWith("document:")));
    if (docChunks.length > 0) {
      docChunks.sort((a, b) => {
        const idxA = a.metadata?.chunkIndex !== undefined ? a.metadata.chunkIndex : 999;
        const idxB = b.metadata?.chunkIndex !== undefined ? b.metadata.chunkIndex : 999;
        return idxA - idxB;
      });
      
      return docChunks.slice(0, nResults).map(m => ({
        id:       m.id,
        document: m.document,
        metadata: {
          userId:          m.userId,
          subject:         m.subject,
          topic:           m.topic,
          timestamp:       m.timestamp,
          isDocumentChunk: m.isDocumentChunk || false,
          documentName:    m.documentName || ""
        },
        distance: 0 // Perfect similarity for start chunks
      }));
    }
  }

  // Calculate cosine similarity or fallback to keyword similarity
  const scored = filtered.map(m => {
    let score = 0;
    if (m.embedding && m.embedding.length > 0 && queryEmbedding && queryEmbedding.length > 0) {
      score = cosineSimilarity(queryEmbedding, m.embedding);
    } else {
      score = wordOverlapSimilarity(queryText || "", m.document || "");
    }

    return {
      id:       m.id,
      document: m.document,
      metadata: {
        userId:          m.userId,
        subject:         m.subject,
        topic:           m.topic,
        timestamp:       m.timestamp,
        isDocumentChunk: m.isDocumentChunk || false,
        documentName:    m.documentName || ""
      },
      distance: 1 - score // distance = 1 - similarity for cosine
    };
  });

  // Sort by highest similarity (smallest distance)
  scored.sort((a, b) => a.distance - b.distance);

  return scored.slice(0, nResults);
}

export function getLocalMaterialsList(userId, subject) {
  const filtered = cachedMemories.filter(m => {
    const userMatch = !userId || m.userId === userId;
    const subMatch  = !subject || m.subject === subject;
    return userMatch && subMatch && (m.isDocumentChunk || (m.topic && m.topic.startsWith("document:")));
  });

  const docsMap = {};
  filtered.forEach(m => {
    const name = m.documentName || (m.topic ? m.topic.replace("document:", "") : "Unknown File");
    if (!docsMap[name]) {
      docsMap[name] = { name, chunkCount: 0, timestamp: m.timestamp || Date.now() };
    }
    docsMap[name].chunkCount++;
  });

  return Object.values(docsMap).sort((a, b) => b.timestamp - a.timestamp);
}
