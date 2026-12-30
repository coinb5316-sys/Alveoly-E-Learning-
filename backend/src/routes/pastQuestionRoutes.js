// src/routes/pastQuestionRoutes.js
import express from "express";
import {
  getPublicExams,
  getPublicExam,
  submitPublicExam,
  getAdminExams,
  getAdminExamById,
  createExam,
  updateExam,
  deleteExam,
  getAdminResults,
  getAttemptDetail,
  getAdminStats,
   getPublicCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/pastQuestionController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

/* ---------- PUBLIC (no auth) ---------- */
router.get("/public", getPublicExams);
router.get("/public/categories", getPublicCategories);
router.get("/public/:idOrSlug", getPublicExam);
router.post("/public/:idOrSlug/submit", optionalAuth, submitPublicExam);

/* ---------- ADMIN ---------- */
router.get("/admin/stats", protect, adminOnly, getAdminStats);
router.get("/admin/categories", protect, adminOnly, getAdminCategories);
router.post("/admin/categories", protect, adminOnly, createCategory);
router.put("/admin/categories/:id", protect, adminOnly, updateCategory);
router.delete("/admin/categories/:id", protect, adminOnly, deleteCategory);
router.get("/admin/results", protect, adminOnly, getAdminResults);
router.get("/admin/results/:attemptId", protect, adminOnly, getAttemptDetail);
router.get("/admin", protect, adminOnly, getAdminExams);
router.get("/admin/:id", protect, adminOnly, getAdminExamById);   // 👈 keep after categories
router.post("/admin", protect, adminOnly, createExam);
router.put("/admin/:id", protect, adminOnly, updateExam);
router.delete("/admin/:id", protect, adminOnly, deleteExam);

export default router;

/* -------------------------------------------------------------
   optionalAuth middleware — attaches req.user if a valid token
   is present, but never rejects the request. We define it inline
   here so we don't have to touch your existing authMiddleware.js.
------------------------------------------------------------- */
import jwt from "jsonwebtoken";
import User from "../models/User.js";

async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (token && process.env.JWT_SECRET) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id || decoded._id).select("-password");
      if (user) req.user = user;
    }
  } catch (_e) {
    // ignore — it's optional
  }
  next();
}