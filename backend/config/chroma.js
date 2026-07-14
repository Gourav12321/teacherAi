import dotenv from "dotenv";

dotenv.config();

const CHROMADB_URL = process.env.CHROMADB_URL || "http://localhost:8000";
const COLLECTION_NAME = "teacher_ai_memories";
let cachedCollectionId = null;

/**
 * Custom fetch helper that handles JSON content types and error throwing.
 */
async function chromaFetch(path, options = {}) {
  const url = `${CHROMADB_URL}${path}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ChromaDB Error [${response.status}] for ${path}: ${errorText}`);
  }

  // Some Chroma endpoints return empty/null or status-only
  if (response.status === 204) return null;
  
  return response.json();
}

/**
 * Gets or creates the default collection, caching its ID.
 */
export async function getCollectionId() {
  if (cachedCollectionId) {
    return cachedCollectionId;
  }

  try {
    // 1. Get all collections
    const collections = await chromaFetch("/api/v1/collections");
    const existing = collections.find((col) => col.name === COLLECTION_NAME);

    if (existing) {
      cachedCollectionId = existing.id;
      return cachedCollectionId;
    }

    // 2. If not found, create it
    console.log(`Creating ChromaDB collection: ${COLLECTION_NAME}`);
    const created = await chromaFetch("/api/v1/collections", {
      method: "POST",
      body: JSON.stringify({
        name: COLLECTION_NAME,
        metadata: { "hnsw:space": "cosine" }
      }),
    });

    cachedCollectionId = created.id;
    return cachedCollectionId;
  } catch (error) {
    console.error("Error connecting to ChromaDB. Is the ChromaDB server running?", error.message);
    throw error;
  }
}

/**
 * Adds an explanation to the collection
 */
export async function addEmbedding({ id, embedding, document, metadata }) {
  const collectionId = await getCollectionId();
  return chromaFetch(`/api/v1/collections/${collectionId}/add`, {
    method: "POST",
    body: JSON.stringify({
      ids: [id],
      embeddings: [embedding],
      metadatas: [metadata],
      documents: [document],
    }),
  });
}

/**
 * Queries the collection for similar documents
 */
export async function queryEmbeddings({ queryEmbedding, nResults = 3, userId, subject }) {
  const collectionId = await getCollectionId();
  const queryBody = {
    query_embeddings: [queryEmbedding],
    n_results: nResults,
    include: ["documents", "metadatas", "distances"],
  };

  // filter by userId and subject if provided using Chroma's metadata filters
  const whereClauses = [];
  if (userId) whereClauses.push({ userId: { "$eq": userId } });
  if (subject) whereClauses.push({ subject: { "$eq": subject } });

  if (whereClauses.length === 1) {
    queryBody.where = whereClauses[0];
  } else if (whereClauses.length > 1) {
    queryBody.where = { "$and": whereClauses };
  }

  const results = await chromaFetch(`/api/v1/collections/${collectionId}/query`, {
    method: "POST",
    body: JSON.stringify(queryBody),
  });

  // format results for easier use
  const formatted = [];
  if (results && results.documents && results.documents[0]) {
    for (let i = 0; i < results.documents[0].length; i++) {
      formatted.push({
        id: results.ids[0][i],
        document: results.documents[0][i],
        metadata: results.metadatas[0][i],
        distance: results.distances[0][i],
      });
    }
  }
  return formatted;
}
