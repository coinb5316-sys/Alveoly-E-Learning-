// routes/admin/pastQuestionAdminRoutes.js
import express from "express";
import mongoose from "mongoose";
import PastQuestion from "../../models/PastQuestion.js";
import PastQuestionItem from "../../models/PastQuestionItem.js";
import PastQuestionAttempt from "../../models/PastQuestionAttempt.js";
import { protect, adminOnly } from "../../middleware/authMiddleware.js"; // adjust to your middleware exports

const router = express.Router();

// Guard all admin routes
router.use(protect, adminOnly);

/* =========================================================
   LIST ALL PAST QUESTIONS (including drafts)
   GET /api/admin/past-questions
========================================================= */
router.get("/", async (req, res) => {
  try {
    const { search, category, subject, isPublished, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (subject && subject !== "all") filter.subject = subject;
    if (isPublished === "true") filter.isPublished = true;
    if (isPublished === "false") filter.isPublished = false;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      PastQuestion.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PastQuestion.countDocuments(filter),
    ]);

    const ids = items.map((i) => i._id);
    const [counts, attemptCounts] = await Promise.all([
      PastQuestionItem.aggregate([
        { $match: { pastQuestion: { $in: ids } } },
        { $group: { _id: "$pastQuestion", count: { $sum: 1 } } },
      ]),
      PastQuestionAttempt.aggregate([
        { $match: { pastQuestion: { $in: ids } } },
        { $group: { _id: "$pastQuestion", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
    const attemptMap = Object.fromEntries(attemptCounts.map((c) => [String(c._id), c.count]));

    res.json({
      success: true,
      data: items.map((i) => ({
        ...i,
        questionCount: countMap[String(i._id)] || 0,
        attemptCount: attemptMap[String(i._id)] || 0,
      })),
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("Admin list past questions error:", err);
    res.status(500).json({ message: "Failed to load past questions" });
  }
});

/* =========================================================
   CREATE PAST QUESTION
   POST /api/admin/past-questions
========================================================= */
router.post("/", async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      subject,
      examYear,
      difficulty,
      isPublished,
      isPremium,
      timeLimit,
      passMark,
      questionsPerAttempt,
      shuffleQuestions,
      showAnswersAfterSubmit,
      showExplanations,
    } = req.body;

    if (!title || !category || !subject) {
      return res.status(400).json({ message: "Title, category and subject are required" });
    }

    const pq = await PastQuestion.create({
      title,
      description,
      category,
      subject,
      examYear,
      difficulty,
      isPublished: !!isPublished,
      isPremium: !!isPremium,
      timeLimit: Number(timeLimit) || 0,
      passMark: Number(passMark) || 50,
      questionsPerAttempt: Number(questionsPerAttempt) || 0,
      shuffleQuestions: !!shuffleQuestions,
      showAnswersAfterSubmit: showAnswersAfterSubmit !== false,
      showExplanations: showExplanations !== false,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: pq });
  } catch (err) {
    console.error("Create past question error:", err);
    res.status(500).json({ message: "Failed to create past question" });
  }
});

/* =========================================================
   GET SINGLE (admin view — includes correct answers)
   GET /api/admin/past-questions/:id
========================================================= */
router.get("/:id", async (req, res) => {
  try {
    const pq = await PastQuestion.findById(req.params.id).lean();
    if (!pq) return res.status(404).json({ message: "Not found" });

    const questions = await PastQuestionItem.find({ pastQuestion: pq._id })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json({ success: true, data: { ...pq, questions } });
  } catch (err) {
    console.error("Admin get past question error:", err);
    res.status(500).json({ message: "Failed to load" });
  }
});

/* =========================================================
   UPDATE PAST QUESTION
   PUT /api/admin/past-questions/:id
========================================================= */
router.put("/:id", async (req, res) => {
  try {
    const pq = await PastQuestion.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!pq) return res.status(404).json({ message: "Not found" });
    res.json({ success: true, data: pq });
  } catch (err) {
    console.error("Update past question error:", err);
    res.status(500).json({ message: "Failed to update" });
  }
});

/* =========================================================
   DELETE PAST QUESTION (cascade questions + attempts)
   DELETE /api/admin/past-questions/:id
========================================================= */
router.delete("/:id", async (req, res) => {
  try {
    const pq = await PastQuestion.findById(req.params.id);
    if (!pq) return res.status(404).json({ message: "Not found" });

    await Promise.all([
      PastQuestionItem.deleteMany({ pastQuestion: pq._id }),
      PastQuestionAttempt.deleteMany({ pastQuestion: pq._id }),
      pq.deleteOne(),
    ]);

    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    console.error("Delete past question error:", err);
    res.status(500).json({ message: "Failed to delete" });
  }
});

/* =========================================================
   ADD QUESTION ITEM
   POST /api/admin/past-questions/:id/questions
========================================================= */
router.post("/:id/questions", async (req, res) => {
  try {
    const pq = await PastQuestion.findById(req.params.id);
    if (!pq) return res.status(404).json({ message: "Past question not found" });

    const { questionText, options, correctOption, explanation, order } = req.body;

    if (!questionText || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: "Question text and at least 2 options are required" });
    }
    if (!correctOption || !options.some((o) => o.label === correctOption)) {
      return res.status(400).json({ message: "correctOption must match one of the option labels" });
    }

    const item = await PastQuestionItem.create({
      pastQuestion: pq._id,
      questionText,
      options,
      correctOption,
      explanation: explanation || "",
      order: Number(order) || 0,
    });

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error("Add question item error:", err);
    res.status(500).json({ message: "Failed to add question" });
  }
});

/* =========================================================
   UPDATE QUESTION ITEM
   PUT /api/admin/past-questions/:id/questions/:qid
========================================================= */
router.put("/:id/questions/:qid", async (req, res) => {
  try {
    const item = await PastQuestionItem.findOneAndUpdate(
      { _id: req.params.qid, pastQuestion: req.params.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: "Question not found" });
    res.json({ success: true, data: item });
  } catch (err) {
    console.error("Update question item error:", err);
    res.status(500).json({ message: "Failed to update question" });
  }
});

/* =========================================================
   DELETE QUESTION ITEM
   DELETE /api/admin/past-questions/:id/questions/:qid
========================================================= */
router.delete("/:id/questions/:qid", async (req, res) => {
  try {
    const item = await PastQuestionItem.findOneAndDelete({
      _id: req.params.qid,
      pastQuestion: req.params.id,
    });
    if (!item) return res.status(404).json({ message: "Question not found" });
    res.json({ success: true, message: "Question deleted" });
  } catch (err) {
    console.error("Delete question item error:", err);
    res.status(500).json({ message: "Failed to delete question" });
  }
});

/* =========================================================
   BULK IMPORT QUESTIONS (array)
   POST /api/admin/past-questions/:id/questions/bulk
   Body: { questions: [{ questionText, options, correctOption, explanation }] }
========================================================= */
router.post("/:id/questions/bulk", async (req, res) => {
  try {
    const pq = await PastQuestion.findById(req.params.id);
    if (!pq) return res.status(404).json({ message: "Past question not found" });

    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: "questions array is required" });
    }

    const docs = questions.map((q, idx) => ({
      pastQuestion: pq._id,
      questionText: q.questionText,
      options: q.options,
      correctOption: q.correctOption,
      explanation: q.explanation || "",
      order: q.order ?? idx,
    }));

    const inserted = await PastQuestionItem.insertMany(docs);
    res.status(201).json({ success: true, data: inserted, count: inserted.length });
  } catch (err) {
    console.error("Bulk add questions error:", err);
    res.status(500).json({ message: "Failed to bulk add questions" });
  }
});

/* =========================================================
   RESULTS — LIST ALL ATTEMPTS FOR A PAST QUESTION
   GET /api/admin/past-questions/:id/results?page=&limit=&search=
========================================================= */
router.get("/:id/results", async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "" } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = { pastQuestion: req.params.id };
    if (search) {
      filter.$or = [
        { guestName: { $regex: search, $options: "i" } },
        { guestEmail: { $regex: search, $options: "i" } },
      ];
    }

    const [attempts, total] = await Promise.all([
      PastQuestionAttempt.find(filter)
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PastQuestionAttempt.countDocuments(filter),
    ]);

    // Aggregate stats
    const statsAgg = await PastQuestionAttempt.aggregate([
      { $match: { pastQuestion: new mongoose.Types.ObjectId(req.params.id) } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          avgScore: { $avg: "$scorePercent" },
          passCount: { $sum: { $cond: ["$passed", 1, 0] } },
          maxScore: { $max: "$scorePercent" },
          minScore: { $min: "$scorePercent" },
        },
      },
    ]);
    const stats = statsAgg[0] || {
      totalAttempts: 0,
      avgScore: 0,
      passCount: 0,
      maxScore: 0,
      minScore: 0,
    };

    res.json({
      success: true,
      data: attempts,
      stats: {
        totalAttempts: stats.totalAttempts,
        avgScore: Math.round(stats.avgScore || 0),
        passCount: stats.passCount,
        passRate: stats.totalAttempts
          ? Math.round((stats.passCount / stats.totalAttempts) * 100)
          : 0,
        maxScore: stats.maxScore,
        minScore: stats.minScore,
      },
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error("Admin results error:", err);
    res.status(500).json({ message: "Failed to load results" });
  }
});

/* =========================================================
   SINGLE ATTEMPT DETAIL (admin view — full answers)
   GET /api/admin/past-questions/attempts/:attemptId
========================================================= */
router.get("/attempts/:attemptId", async (req, res) => {
  try {
    const attempt = await PastQuestionAttempt.findById(req.params.attemptId).lean();
    if (!attempt) return res.status(404).json({ message: "Attempt not found" });

    const questions = await PastQuestionItem.find({
      _id: { $in: attempt.answers.map((a) => a.question) },
    }).lean();
    const qMap = new Map(questions.map((q) => [String(q._id), q]));

    const detailed = attempt.answers.map((a) => {
      const q = qMap.get(String(a.question));
      return {
        questionId: a.question,
        questionText: q?.questionText || "(deleted question)",
        options: q?.options || [],
        selectedOption: a.selectedOption,
        correctOption: q?.correctOption,
        isCorrect: a.isCorrect,
        explanation: q?.explanation || "",
      };
    });

    res.json({ success: true, data: { ...attempt, answers: detailed } });
  } catch (err) {
    console.error("Admin attempt detail error:", err);
    res.status(500).json({ message: "Failed to load attempt" });
  }
});

/* =========================================================
   OVERVIEW STATS (all past questions)
   GET /api/admin/past-questions/stats/overview
========================================================= */
router.get("/stats/overview", async (req, res) => {
  try {
    const [totalPQ, publishedPQ, totalQuestions, totalAttempts] = await Promise.all([
      PastQuestion.countDocuments(),
      PastQuestion.countDocuments({ isPublished: true }),
      PastQuestionItem.countDocuments({ isActive: true }),
      PastQuestionAttempt.countDocuments(),
    ]);

    res.json({
      success: true,
      data: { totalPQ, publishedPQ, totalQuestions, totalAttempts },
    });
  } catch (err) {
    console.error("Overview stats error:", err);
    res.status(500).json({ message: "Failed to load stats" });
  }
});

export default router;