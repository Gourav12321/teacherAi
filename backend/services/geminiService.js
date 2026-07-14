import dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash";

/**
 * Checks if the Gemini API Key is configured.
 */
export function isGeminiEnabled() {
  return !!API_KEY && API_KEY !== "YOUR_GEMINI_API_KEY_HERE";
}

/**
 * Call the Gemini API to generate content with chat history.
 */
export async function generateGeminiChat({ systemInstruction, history = [], message }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

  // Format history for Gemini API: Alternating user/model roles
  const contents = [];
  
  history.forEach((msg) => {
    // Skip system prompts in history since they go in systemInstruction
    if (msg.role === "system") return;
    
    contents.push({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }]
    });
  });

  // Append current message
  contents.push({
    role: "user",
    parts: [{ text: message }]
  });

  const body = {
    contents,
    generationConfig: {
      temperature: 0.7,
    }
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API Error [${response.status}]: ${errText}`);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!candidateText) {
      throw new Error("Gemini returned an empty content candidate.");
    }
    
    return candidateText;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error("Error generating chat from Gemini API:", error.message);
    throw error;
  }
}

/**
 * Call the Gemini API to generate embeddings for a given text.
 */
export async function generateGeminiEmbedding(text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${API_KEY}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

  const body = {
    model: "models/gemini-embedding-001",
    content: {
      parts: [{ text }]
    }
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini Embeddings Error [${response.status}]: ${errText}`);
    }

    const data = await response.json();
    const values = data.embedding?.values;
    
    if (!values) {
      throw new Error("Gemini returned empty embedding response.");
    }
    
    return values;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error("Error generating embedding from Gemini API:", error.message);
    throw error;
  }
}
