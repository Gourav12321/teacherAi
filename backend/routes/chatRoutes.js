import express from "express";
import {
  handleChat,
  handleTopicSelect,
  handlePhaseTransition,
  resetProfile,
} from "../controllers/chatController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/",              authMiddleware, handleChat);
router.post("/topic-select",  authMiddleware, handleTopicSelect);
router.post("/phase",         authMiddleware, handlePhaseTransition);
router.post("/reset",         authMiddleware, resetProfile);

export default router;
