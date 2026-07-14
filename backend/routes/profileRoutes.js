import express from "express";
import { getProfile, updateLearningStyle, updateActiveChapter, createCourse, uploadMaterial, getMaterials, createCourseFromFile } from "../controllers/profileController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:subject", authMiddleware, getProfile);
router.put("/:subject/style", authMiddleware, updateLearningStyle);
router.put("/:subject/active-chapter", authMiddleware, updateActiveChapter);
router.post("/course", authMiddleware, createCourse);
router.post("/:subject/upload-material", authMiddleware, uploadMaterial);
router.get("/:subject/materials", authMiddleware, getMaterials);
router.post("/course-from-file", authMiddleware, createCourseFromFile);

export default router;
