import dotenv from "dotenv";
import { isGeminiEnabled, generateGeminiChat, generateGeminiEmbedding } from "./geminiService.js";

dotenv.config();

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL || "llama3.1:8b";
const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";

/**
 * Sends a message sequence to the configured LLM API (Gemini or local Ollama)
 */
export async function generateChat(messages, options = {}) {
  // 1. Try Gemini API first if configured
  if (isGeminiEnabled()) {
    try {
      console.log(`[Router] Routing generation request to Gemini API...`);
      const systemMsg = messages.find(m => m.role === "system");
      const userMsg = messages[messages.length - 1];
      const history = messages.slice(0, -1).filter(m => m.role !== "system");

      return await generateGeminiChat({
        systemInstruction: systemMsg ? systemMsg.content : "",
        history,
        message: userMsg ? userMsg.content : ""
      });
    } catch (geminiError) {
      console.warn(`⚠️ [Router] Gemini API failed (${geminiError.message}). Falling back to local Ollama...`);
    }
  }

  // 2. Default/Fallback to local Ollama Chat REST API
  const url = `${OLLAMA_URL}/api/chat`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout
  
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages,
        options: {
          temperature: 0.7,
          ...options
        },
        stream: false,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ollama Chat Error [${response.status}]: ${errText}`);
    }

    const data = await response.json();
    return data.message?.content || "";
  } catch (error) {
    clearTimeout(timeoutId);
    console.error("❌ Error generating chat from Ollama:", error.message);
    throw new Error(
      `Both Gemini and Ollama failed. Ollama error: ${error.message}`
    );
  }
}

/**
 * Generates an embedding vector using the configured LLM API (Gemini or local Ollama)
 */
export async function generateEmbedding(text) {
  // 1. Try Gemini Embeddings first if configured
  if (isGeminiEnabled()) {
    try {
      return await generateGeminiEmbedding(text);
    } catch (geminiError) {
      console.warn(`⚠️ [Router] Gemini Embeddings failed (${geminiError.message}). Falling back to local Ollama...`);
    }
  }

  // 2. Default/Fallback to local Ollama Embeddings REST API
  const url = `${OLLAMA_URL}/api/embeddings`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: EMBED_MODEL,
        prompt: text,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ollama Embeddings Error [${response.status}]: ${errText}`);
    }

    const data = await response.json();
    if (!data.embedding) {
      throw new Error("Ollama returned empty embedding response.");
    }
    return data.embedding;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error("❌ Error generating embedding from Ollama:", error.message);
    throw new Error(
      `Both Gemini and Ollama embeddings failed. Ollama error: ${error.message}`
    );
  }
}
