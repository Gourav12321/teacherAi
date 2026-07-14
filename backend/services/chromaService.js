import crypto from "crypto";
import { addEmbedding, queryEmbeddings } from "../config/chroma.js";
import { generateEmbedding } from "./ollamaService.js";
import { addLocalMemory, queryLocalMemories, addLocalMemoriesBulk, getLocalMaterialsList } from "./fileDatabaseService.js";



/**
 * Saves a teaching explanation to ChromaDB or local JSON vector file for long-term memory.
 */
export async function saveExplanation({ userId, subject, topic, document }) {
  try {
    const embedding = await generateEmbedding(document);
    const id = crypto.randomUUID();
    
    const metadata = {
      userId,
      subject,
      topic,
      timestamp: Date.now(),
    };

    try {
      // Try cloud/local ChromaDB first
      await addEmbedding({
        id,
        embedding,
        document,
        metadata,
      });
      console.log(`Saved explanation to ChromaDB vector store: [ID: ${id}] for Topic: ${topic}`);
    } catch (chromaErr) {
      console.warn(`⚠️ ChromaDB failed to save explanation: ${chromaErr.message}. Storing in local backup JSON...`);
      // Fallback to local JSON vector persistence
      await addLocalMemory({
        id,
        embedding,
        document,
        metadata,
      });
    }
    
    return id;
  } catch (error) {
    console.error("Failed to save explanation in vector memory:", error.message);
    return null;
  }
}

/**
 * Retrieval Augmented Generation (RAG): Queries the vector store for previous explanation contexts.
 */
export async function searchPastExplanations({ userId, subject, queryText, limit = 3 }) {
  try {
    const queryEmbedding = await generateEmbedding(queryText);
    
    try {
      // Try ChromaDB first
      const memories = await queryEmbeddings({
        queryEmbedding,
        nResults: limit,
        userId,
        subject,
      });
      return memories;
    } catch (chromaErr) {
      console.warn(`⚠️ ChromaDB query failed: ${chromaErr.message}. Querying local JSON vector backup...`);
      // Fallback to local JSON vector query (cosine similarity)
      return await queryLocalMemories({
        queryEmbedding,
        queryText,
        nResults: limit,
        userId,
        subject,
      });
    }
  } catch (error) {
    console.error("Failed to query vector memories:", error.message);
    return []; // Return empty array so the chat logic can fallback gracefully
  }
}

/**
 * Splits document text into overlapping chunks, generates embeddings, and saves them to vector storage.
 */
export async function saveDocumentChunks({ userId, subject, documentName, textContent }) {
  try {
    const chunkSize = 800;
    const chunkOverlap = 150;
    const chunks = [];
    
    let index = 0;
    while (index < textContent.length) {
      const chunk = textContent.substring(index, index + chunkSize).trim();
      if (chunk.length > 5) {
        chunks.push(chunk);
      }
      index += (chunkSize - chunkOverlap);
    }

    console.log(`[RAG Service] Chunked "${documentName}" into ${chunks.length} chunks.`);

    // Cap the chunks to 250 for performance safety with local APIs
    const maxChunks = 250;
    let slicedChunks = chunks;
    if (chunks.length > maxChunks) {
      console.warn(`[RAG Service] Document "${documentName}" has ${chunks.length} chunks. Slicing to first ${maxChunks} chunks to prevent server lag.`);
      slicedChunks = chunks.slice(0, maxChunks);
    }

    const localMemoriesToSave = [];
    const batchSize = 10;

    for (let i = 0; i < slicedChunks.length; i += batchSize) {
      const batch = slicedChunks.slice(i, i + batchSize);
      
      // Process batch embeddings concurrently (10 at a time)
      const batchPromises = batch.map(async (chunkText, index) => {
        const chunkIndex = i + index;
        let embedding = [];
        try {
          embedding = await generateEmbedding(chunkText);
        } catch (embedErr) {
          console.warn(`⚠️ [RAG Service] Failed to generate embedding for chunk ${chunkIndex + 1} (rate-limited/offline). Using text-matching fallback.`);
          embedding = [];
        }
        const id = crypto.randomUUID();

        const metadata = {
          userId,
          subject,
          topic: `document:${documentName}`,
          documentName,
          chunkIndex,
          totalChunks: slicedChunks.length,
          isDocumentChunk: true,
          timestamp: Date.now()
        };

        return { id, embedding, document: chunkText, metadata };
      });

      const embeddedBatch = await Promise.all(batchPromises);

      // Save batch elements
      for (const item of embeddedBatch) {
        try {
          await addEmbedding({
            id: item.id,
            embedding: item.embedding,
            document: item.document,
            metadata: item.metadata
          });
        } catch (chromaErr) {
          localMemoriesToSave.push(item);
        }
      }

      console.log(`[RAG Service] Embedded batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(slicedChunks.length / batchSize)}...`);
    }

    // Save all local database writes in ONE single bulk write to prevent blocking disk I/O
    if (localMemoriesToSave.length > 0) {
      await addLocalMemoriesBulk(localMemoriesToSave);
    }

    console.log(`[RAG Service] Successfully saved ${slicedChunks.length} embedded chunks for "${documentName}".`);
    return slicedChunks.length;
  } catch (error) {
    console.error("Failed to save document chunks:", error.message);
    throw error;
  }
}

export async function getMaterialsList({ userId, subject }) {
  try {
    return getLocalMaterialsList(userId, subject);
  } catch (error) {
    console.error("Failed to fetch materials list:", error.message);
    return [];
  }
}
