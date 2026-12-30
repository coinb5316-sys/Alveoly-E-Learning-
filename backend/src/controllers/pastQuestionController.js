// src/controllers/pastQuestionController.js
import PastQuestionExam from "../models/PastQuestionExam.js";
import PastQuestionAttempt from "../models/PastQuestionAttempt.js";
import { createNotification } from "./notificationController.js";

/* ============================================================
   HELPERS
============================================================ */

// Strip correctAnswer + explanation so public users can't cheat
const sanitizeExamForClient = (exam, { includeAnswers = false } = {}) => {
  const doc = exam.toObject ? exam.toObject() : exam;
  return {
    _id: doc._id,
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    category: doc.category,
    year: doc.year,
    examType: doc.examType,
    durationMinutes: doc.durationMinutes,
    passMark: doc.passMark,
    attemptsCount: doc.attemptsCount,
    createdAt: doc.createdAt,
    questions: (doc.questions || []).map((q, idx) => ({
      questionIndex: idx,
      questionText: q.questionText,
      options: q.options,
      points: q.points,
      ...(includeAnswers
        ? { correctAnswer: q.correctAnswer, explanation: q.explanation }
        : {}),
    })),
  };
};

/* ============================================================
   PUBLIC
============================================================ */

// GET /api/past-questions/public
// List published exams — public, no auth
export const getPublicExams = async (req, res) => {
  try {
    const { category, year, search, page = 1, limit = 24 } = req.query;
    const filter = { isPublished: true };

    if (category && category !== "All") filter.category = category;
    if (year && year !== "All") filter.year = Number(year);
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [exams, total] = await Promise.all([
      PastQuestionExam.find(filter)
        .select(
          "title slug description category year examType durationMinutes passMark attemptsCount createdAt questions"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      PastQuestionExam.countDocuments(filter),
    ]);

    // Only return metadata + question COUNT, not the questions themselves
    const safe = exams.map((e) => ({
      _id: e._id,
      title: e.title,
      slug: e.slug,
      description: e.description,
      category: e.category,
      year: e.year,
      examType: e.examType,
      durationMinutes: e.durationMinutes,
      passMark: e.passMark,
      attemptsCount: e.attemptsCount,
      questionCount: e.questions.length,
      createdAt: e.createdAt,
    }));

    res.json({
      exams: safe,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error("getPublicExams error:", err);
    res.status(500).json({ message: "Failed to load past questions" });
  }
};

// GET /api/past-questions/public/:idOrSlug
// Single exam WITHOUT answers — public
export const getPublicExam = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isObjectId = /^[a-f\d]{24}$/i.test(idOrSlug);

    const exam = await PastQuestionExam.findOne(
      isObjectId ? { _id: idOrSlug, isPublished: true } : { slug: idOrSlug, isPublished: true }
    );

    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    res.json(sanitizeExamForClient(exam, { includeAnswers: false }));
  } catch (err) {
    console.error("getPublicExam error:", err);
    res.status(500).json({ message: "Failed to load exam" });
  }
};

// POST /api/past-questions/public/:idOrSlug/submit
// Body: { answers: [{questionIndex, selectedOption}], guestName?, guestEmail?, timeSpentSeconds? }
// Public submit — works for guests and logged-in users.
// Returns full result with correct answers + explanations immediately.
export const submitPublicExam = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const { answers = [], guestName, guestEmail, timeSpentSeconds = 0 } = req.body;

    const isObjectId = /^[a-f\d]{24}$/i.test(idOrSlug);
    const exam = await PastQuestionExam.findOne(
      isObjectId ? { _id: idOrSlug, isPublished: true } : { slug: idOrSlug, isPublished: true }
    );

    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }
    if (!exam.questions || exam.questions.length === 0) {
      return res.status(400).json({ message: "This exam has no questions" });
    }

    // Build a map for O(1) lookup
    const answerMap = new Map();
    for (const a of answers) {
      if (typeof a?.questionIndex === "number") {
        answerMap.set(a.questionIndex, Number(a.selectedOption));
      }
    }

    let score = 0;
    let totalPoints = 0;

    const review = exam.questions.map((q, idx) => {
      const pts = q.points || 1;
      totalPoints += pts;
      const selected = answerMap.has(idx) ? answerMap.get(idx) : -1;
      const isCorrect = selected === q.correctAnswer;
      if (isCorrect) score += pts;
      return {
        questionIndex: idx,
        questionText: q.questionText,
        options: q.options,
        selectedOption: selected,
        correctAnswer: q.correctAnswer,
        isCorrect,
        points: pts,
        explanation: q.explanation || "",
      };
    });

    const percentage =
      totalPoints > 0 ? Math.round((score / totalPoints) * 100 * 100) / 100 : 0;
    const passed = percentage >= (exam.passMark || 50);

    // Save the attempt
    const attempt = await PastQuestionAttempt.create({
      exam: exam._id,
      user: req.user?._id || null, // set by optional auth middleware if present
      guestName: guestName || "",
      guestEmail: guestEmail || "",
      answers: review.map((r) => ({
        questionIndex: r.questionIndex,
        selectedOption: r.selectedOption,
      })),
      score,
      totalPoints,
      percentage,
      passed,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
    });

    // Increment attempt counter atomically
    await PastQuestionExam.updateOne(
      { _id: exam._id },
      { $inc: { attemptsCount: 1 } }
    );

    // Optional: notify admin in real time
    try {
      await createNotification({
        title: "New past-question attempt",
        message: `${guestName || req.user?.name || "A visitor"} completed "${exam.title}" — ${percentage}%`,
        type: "past_question_attempt",
        recipient: "admin",
      });
    } catch (notifyErr) {
      // Non-fatal — never fail the submission because of notifications
      console.warn("Notification skipped:", notifyErr.message);
    }

    res.status(201).json({
      attemptId: attempt._id,
      examId: exam._id,
      examTitle: exam.title,
      score,
      totalPoints,
      percentage,
      passed,
      passMark: exam.passMark,
      showAnswersAfterSubmit: exam.showAnswersAfterSubmit,
      // Send full review only if admin enabled it
      review: exam.showAnswersAfterSubmit ? review : undefined,
      submittedAt: attempt.submittedAt,
    });
  } catch (err) {
    console.error("submitPublicExam error:", err);
    res.status(500).json({ message: "Failed to submit exam" });
  }
};

/* ============================================================
   ADMIN
============================================================ */

// GET /api/past-questions/admin
export const getAdminExams = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (category && category !== "All") filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [exams, total] = await Promise.all([
      PastQuestionExam.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      PastQuestionExam.countDocuments(filter),
    ]);
    res.json({ exams, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    console.error("getAdminExams error:", err);
    res.status(500).json({ message: "Failed to load exams" });
  }
};

// GET /api/past-questions/admin/:id  (full doc incl. answers)
export const getAdminExamById = async (req, res) => {
  try {
    const exam = await PastQuestionExam.findById(req.params.id);
    if (!exam) return res.status(404).json({ message: "Exam not found" });
    res.json(exam);
  } catch (err) {
    console.error("getAdminExamById error:", err);
    res.status(500).json({ message: "Failed to load exam" });
  }
};

// POST /api/past-questions/admin
export const createExam = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      programId,
      year,
      examType,
      durationMinutes,
      passMark,
      questions,
      isPublished,
      showAnswersAfterSubmit,
    } = req.body;

    if (!title || !category) {
      return res.status(400).json({ message: "Title and category are required" });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: "At least one question is required" });
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText || !Array.isArray(q.options) || q.options.length < 2) {
        return res
          .status(400)
          .json({ message: `Question ${i + 1} is invalid (needs text + 2 options)` });
      }
      if (
        typeof q.correctAnswer !== "number" ||
        q.correctAnswer < 0 ||
        q.correctAnswer >= q.options.length
      ) {
        return res
          .status(400)
          .json({ message: `Question ${i + 1} has an invalid correct answer index` });
      }
    }

    const exam = await PastQuestionExam.create({
      title,
      description,
      category,
      programId: programId || null,
      year: year || null,
      examType: examType || "General",
      durationMinutes: Number(durationMinutes) || 0,
      passMark: Number(passMark) || 50,
      questions,
      isPublished: Boolean(isPublished),
      showAnswersAfterSubmit:
        showAnswersAfterSubmit === undefined ? true : Boolean(showAnswersAfterSubmit),
      createdBy: req.user?._id || null,
    });

    res.status(201).json(exam);
  } catch (err) {
    console.error("createExam error:", err);
    res.status(500).json({ message: err.message || "Failed to create exam" });
  }
};

// PUT /api/past-questions/admin/:id
export const updateExam = async (req, res) => {
  try {
    const exam = await PastQuestionExam.findById(req.params.id);
    if (!exam) return res.status(404).json({ message: "Exam not found" });

    const fields = [
      "title",
      "description",
      "category",
      "programId",
      "year",
      "examType",
      "durationMinutes",
      "passMark",
      "questions",
      "isPublished",
      "showAnswersAfterSubmit",
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) exam[f] = req.body[f];
    }
    await exam.save();
    res.json(exam);
  } catch (err) {
    console.error("updateExam error:", err);
    res.status(500).json({ message: err.message || "Failed to update exam" });
  }
};

// DELETE /api/past-questions/admin/:id
export const deleteExam = async (req, res) => {
  try {
    const exam = await PastQuestionExam.findByIdAndDelete(req.params.id);
    if (!exam) return res.status(404).json({ message: "Exam not found" });
    // Also clean up attempts for this exam
    await PastQuestionAttempt.deleteMany({ exam: exam._id });
    res.json({ message: "Exam deleted", id: exam._id });
  } catch (err) {
    console.error("deleteExam error:", err);
    res.status(500).json({ message: "Failed to delete exam" });
  }
};

// GET /api/past-questions/admin/results
// Query: examId?, page?, limit?
export const getAdminResults = async (req, res) => {
  try {
    const { examId, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (examId) filter.exam = examId;

    const skip = (Number(page) - 1) * Number(limit);
    const [results, total] = await Promise.all([
      PastQuestionAttempt.find(filter)
        .populate("exam", "title category year examType passMark")
        .populate("user", "name email")
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      PastQuestionAttempt.countDocuments(filter),
    ]);

    res.json({
      results,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    console.error("getAdminResults error:", err);
    res.status(500).json({ message: "Failed to load results" });
  }
};

// GET /api/past-questions/admin/results/:attemptId
export const getAttemptDetail = async (req, res) => {
  try {
    const attempt = await PastQuestionAttempt.findById(req.params.attemptId)
      .populate("exam")
      .populate("user", "name email");
    if (!attempt) return res.status(404).json({ message: "Attempt not found" });

    // Build a detailed review using the exam's questions
    const exam = attempt.exam;
    const answerMap = new Map(
      attempt.answers.map((a) => [a.questionIndex, a.selectedOption])
    );
    const review = (exam?.questions || []).map((q, idx) => {
      const selected = answerMap.has(idx) ? answerMap.get(idx) : -1;
      return {
        questionIndex: idx,
        questionText: q.questionText,
        options: q.options,
        selectedOption: selected,
        correctAnswer: q.correctAnswer,
        isCorrect: selected === q.correctAnswer,
        points: q.points || 1,
        explanation: q.explanation || "",
      };
    });

    res.json({ attempt, review });
  } catch (err) {
    console.error("getAttemptDetail error:", err);
    res.status(500).json({ message: "Failed to load attempt" });
  }
};

// GET /api/past-questions/admin/stats
export const getAdminStats = async (req, res) => {
  try {
    const [examCount, publishedCount, attemptCount, avgAgg] = await Promise.all([
      PastQuestionExam.countDocuments(),
      PastQuestionExam.countDocuments({ isPublished: true }),
      PastQuestionAttempt.countDocuments(),
      PastQuestionAttempt.aggregate([
        { $group: { _id: null, avg: { $avg: "$percentage" } } },
      ]),
    ]);
    res.json({
      examCount,
      publishedCount,
      attemptCount,
      averagePercentage: avgAgg[0]?.avg ? Math.round(avgAgg[0].avg * 100) / 100 : 0,
    });
  } catch (err) {
    console.error("getAdminStats error:", err);
    res.status(500).json({ message: "Failed to load stats" });
  }
};

/* ============================================================
   CATEGORY MANAGEMENT
============================================================ */

import PastQuestionCategory from "../models/PastQuestionCategory.js";

/* ---------- PUBLIC: list active categories ---------- */
export const getPublicCategories = async (_req, res) => {
  try {
    const categories = await PastQuestionCategory.find({ isActive: true })
      .sort({ order: 1, name: 1 })
      .select("name description order");
    res.json({ categories });
  } catch (err) {
    console.error("getPublicCategories error:", err);
    res.status(500).json({ message: "Failed to load categories" });
  }
};

/* ---------- ADMIN: list ALL categories (active + inactive) ---------- */
export const getAdminCategories = async (_req, res) => {
  try {
    const categories = await PastQuestionCategory.find()
      .sort({ order: 1, name: 1 });

    // Also count exams per category for convenience
    const counts = await PastQuestionExam.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(
      counts.map((c) => [c._id, c.count])
    );

    const enriched = categories.map((c) => ({
      ...c.toObject(),
      examCount: countMap[c.name] || 0,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    console.error("getAdminCategories error:", err);
    res.status(500).json({ message: "Failed to load categories" });
  }
};

/* ---------- ADMIN: create category ---------- */
export const createCategory = async (req, res) => {
  try {
    const { name, description, order } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const exists = await PastQuestionCategory.findOne({
      name: new RegExp(`^${name.trim()}$`, "i"),
    });
    if (exists) {
      return res.status(409).json({
        message: `A category called "${name.trim()}" already exists`,
      });
    }

    const category = await PastQuestionCategory.create({
      name: name.trim(),
      description: (description || "").trim(),
      order: Number(order) || 0,
    });

    res.status(201).json(category);
  } catch (err) {
    console.error("createCategory error:", err);
    res.status(500).json({ message: err.message || "Failed to create category" });
  }
};

/* ---------- ADMIN: update category ---------- */
export const updateCategory = async (req, res) => {
  try {
    const { name, description, order, isActive } = req.body;
    const category = await PastQuestionCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    const oldName = category.name;

    if (name !== undefined && name.trim() !== "") {
      // If renaming, check uniqueness against other categories
      if (name.trim().toLowerCase() !== oldName.toLowerCase()) {
        const clash = await PastQuestionCategory.findOne({
          _id: { $ne: category._id },
          name: new RegExp(`^${name.trim()}$`, "i"),
        });
        if (clash) {
          return res.status(409).json({
            message: `A category called "${name.trim()}" already exists`,
          });
        }
      }
      category.name = name.trim();
    }

    if (description !== undefined) category.description = description.trim();
    if (order !== undefined) category.order = Number(order) || 0;
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();

    // If renamed, cascade the new name onto exams that referenced the old name
    if (oldName !== category.name) {
      await PastQuestionExam.updateMany(
        { category: oldName },
        { $set: { category: category.name } }
      );
    }

    res.json(category);
  } catch (err) {
    console.error("updateCategory error:", err);
    res.status(500).json({ message: err.message || "Failed to update category" });
  }
};

/* ---------- ADMIN: delete category ---------- */
export const deleteCategory = async (req, res) => {
  try {
    const category = await PastQuestionCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    // Safety: block delete if any exam still uses this category
    const usedCount = await PastQuestionExam.countDocuments({
      category: category.name,
    });
    if (usedCount > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" — ${usedCount} exam${
          usedCount > 1 ? "s" : ""
        } still use it. Rename them or move them first.`,
      });
    }

    await category.deleteOne();
    res.json({ message: "Category deleted", id: category._id });
  } catch (err) {
    console.error("deleteCategory error:", err);
    res.status(500).json({ message: "Failed to delete category" });
  }
};