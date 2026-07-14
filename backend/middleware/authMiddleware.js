import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "teacher-ai-default-secret-key-13579";

export default function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Access denied. No authentication token provided." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Assign user details to request object
    req.user = decoded; // Contains { id, name, email }
    next();
  } catch (err) {
    console.error("[Auth Middleware] Token validation failed:", err.message);
    return res.status(401).json({ error: "Access denied. Invalid or expired token." });
  }
}
