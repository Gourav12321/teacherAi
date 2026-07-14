import {
  processTeacherChat,
  resetInMemoryProfile,
  selectTopic,
  transitionPhase,
  getOrCreateProfile,
} from "../services/teacherService.js";
import LearningProfile from "../models/LearningProfile.js";
import { isMongoConnected } from "../config/db.js";

/** Main chat handler */
export async function handleChat(req, res) {
  try {
    const { subject, message, history, teachingState } = req.body;
    const userId = req.user.id;

    if (!subject || !message) {
      return res.status(400).json({ error: "subject and message are required" });
    }

    const result = await processTeacherChat({ userId, subject, message, history, teachingState });
    return res.json(result);
  } catch (err) {
    console.error("Chat handler error:", err.message);
    return res.status(500).json({
      error: "Failed to communicate with the AI. Verify Ollama is running.",
    });
  }
}

/** Topic selection — triggered when student clicks a topic card */
export async function handleTopicSelect(req, res) {
  try {
    const { subject, chapterId, topicName } = req.body;
    const userId = req.user.id;

    if (!subject || !chapterId || !topicName) {
      return res.status(400).json({ error: "subject, chapterId, and topicName are required" });
    }

    const result = await selectTopic({ userId, subject, chapterId, topicName });
    return res.json(result);
  } catch (err) {
    console.error("Topic select error:", err.message);
    return res.status(500).json({ error: "Failed to select topic" });
  }
}

/** Phase transition — triggered by UI comprehension buttons */
export async function handlePhaseTransition(req, res) {
  try {
    const { subject, newPhase } = req.body;
    const userId = req.user.id;
    if (!subject || !newPhase) {
      return res.status(400).json({ error: "subject and newPhase are required" });
    }
    const result = await transitionPhase({ userId, subject, newPhase });
    return res.json(result);
  } catch (err) {
    console.error("Phase transition error:", err.message);
    return res.status(500).json({ error: "Failed to transition phase" });
  }
}

/** Reset learning profile */
export async function resetProfile(req, res) {
  try {
    const { subject } = req.body;
    const userId = req.user.id;
    if (!subject) {
      return res.status(400).json({ error: "subject is required" });
    }

    if (isMongoConnected) {
      await LearningProfile.findOneAndDelete({ userId, subject });
    } else {
      resetInMemoryProfile(userId, subject);
    }

    return res.json({ status: "success", message: `Progress reset for ${subject}` });
  } catch (err) {
    console.error("Reset profile error:", err.message);
    return res.status(500).json({ error: "Failed to reset profile" });
  }
}
