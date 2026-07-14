import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isMongoConnected } from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "teacher-ai-default-secret-key-13579";

/**
 * Register a new user account
 */
export async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password parameters are required" });
    }

    const emailNormalized = email.toLowerCase().trim();

    if (isMongoConnected) {
      const existingUser = await User.findOne({ email: emailNormalized });
      if (existingUser) {
        return res.status(400).json({ error: "An account with this email already exists" });
      }

      const user = new User({ name, email: emailNormalized, password });
      await user.save();

      const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
      return res.status(201).json({
        status: "success",
        token,
        user: { id: user._id, name: user.name, email: user.email }
      });
    } else {
      // Local/offline fallback mock user registration
      const mockId = `mock_user_${Date.now()}`;
      const token = jwt.sign({ id: mockId, name, email: emailNormalized }, JWT_SECRET, { expiresIn: "7d" });
      return res.status(201).json({
        status: "success",
        token,
        user: { id: mockId, name, email: emailNormalized },
        offline: true
      });
    }
  } catch (error) {
    console.error("[Auth Controller] Registration error:", error.message);
    return res.status(500).json({ error: "Failed to register user account" });
  }
}

/**
 * Authenticate credentials and return signed token
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password parameters are required" });
    }

    const emailNormalized = email.toLowerCase().trim();

    if (isMongoConnected) {
      const user = await User.findOne({ email: emailNormalized });
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
      return res.json({
        status: "success",
        token,
        user: { id: user._id, name: user.name, email: user.email }
      });
    } else {
      // Local/offline mock user login fallback
      const mockId = `mock_user_${emailNormalized.split("@")[0] || "guest"}`;
      const name = emailNormalized.split("@")[0] || "Guest Student";
      const token = jwt.sign({ id: mockId, name, email: emailNormalized }, JWT_SECRET, { expiresIn: "7d" });
      return res.json({
        status: "success",
        token,
        user: { id: mockId, name, email: emailNormalized },
        offline: true
      });
    }
  } catch (error) {
    console.error("[Auth Controller] Login error:", error.message);
    return res.status(500).json({ error: "Failed to authenticate login credentials" });
  }
}

/**
 * Return current user details
 */
export async function getMe(req, res) {
  try {
    // req.user is set by authMiddleware
    return res.json({
      status: "success",
      user: req.user
    });
  } catch (error) {
    console.error("[Auth Controller] getMe error:", error.message);
    return res.status(500).json({ error: "Failed to retrieve user profile" });
  }
}
