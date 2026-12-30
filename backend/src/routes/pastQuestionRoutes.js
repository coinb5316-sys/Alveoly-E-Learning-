// routes/pastQuestionRoutes.js
import express from "express";
import rateLimit from "express-rate-limit";
import PastQuestion from "../models/PastQuestion.js";
import PastQuestionItem from "../models/PastQuestionItem.js";
import PastQuestionAttempt from "../models/PastQuestionAttempt.js";

const router = express.Router();

// Rate-limit public submissions to stop spam
const submitLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { message: "Too many submissions. Please wait a minute." },
});

/* =========================================================
   PUBLIC — LIST PUBLISHED PAST QUESTIONS
   GET /api/past-questions?category=&subject=&search=&page=&limit=
========================================================= */
router.get("/", async (req, res) => {
  try {
    const {
      category,
      subject,
      search,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isPublished: true };
    if (category && category !== "all") filter.category = category;
    if (subject && subject !== "all") filter.subject = subject;

    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
        { subject: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      PastQuestion.find(filter)
        .select(
          "title description category subject examYear difficulty isPremium timeLimit questionsPerAttempt totalAttempts createdAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PastQuestion.countDocuments(filter),
    ]);

    // Attach question counts
    const ids = items.map((i) => i._id);
    const counts = await PastQuestionItem.aggregate([
      { $match: { pastQuestion: { $in: ids }, isActive: true } },
      { $group: { _id: "$pastQuestion", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(
      counts.map((c) => [String(c._id), c.count])
    );

    const data = items.map((i) => ({
      ...i,
      questionCount: countMap[String(i._id)] || 0,
    }));

    res.json({
      success: true,
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error("List past questions error:", err);
    res.status(500).json({ message: "Failed to load past questions" });
  }
});

/* =========================================================
   PUBLIC — GET SINGLE PAST QUESTION (META + QUESTIONS, NO ANSWERS)
   GET /api/past-questions/:id
========================================================= */
router.get("/:id", async (req, res) => {
  try {
    const pq = await PastQuestion.findById(req.params.id).lean();
    if (!pq || !pq.isPublished) {
      return res.status(404).json({ message: "Past question not found" });
    }

    const questions = await PastQuestionItem.find({
      pastQuestion: pq._id,
      isActive: true,
    })
      .select("questionText options order") // deliberately omit correctOption + explanation
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json({
      success: true,
      data: {
        ...pq,
        questions,
      },
    });
  } catch (err) {
    console.error("Get past question error:", err);
    res.status(500).json({ message: "Failed to load past question" });
  }
});

/* =========================================================
   PUBLIC — SUBMIT ATTEMPT
   POST /api/past-questions/:id/submit
   Body: { answers: [{ questionId, selectedOption }], guestName, guestEmail, timeSpentSeconds, submissionKey }
   Returns full result WITH correct answers + explanations.
========================================================= */
router.post("/:id/submit", submitLimiter, async (req, res) => {
  try {
    const { answers = [], guestName = "", guestEmail = "", timeSpentSeconds = 0, submissionKey } = req.body;

    const pq = await PastQuestion.findById(req.params.id).lean();
    if (!pq || !pq.isPublished) {
      return res.status(404).json({ message: "Past question not found" });
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ message: "No answers submitted" });
    }

    // Idempotency: if same submissionKey exists, return that attempt
    if (submissionKey) {
      const existing = await PastQuestionAttempt.findOne({ submissionKey }).lean();
      if (existing) {
        return res.json({ success: true, data: await buildResultPayload(pq, existing) });
      }
    }

    const questionIds = answers.map((a) => a.questionId).filter(Boolean);
    if (questionIds.length === 0) {
      return res.status(400).json({ message: "Invalid answers payload" });
    }

    // Load all real questions (with correct answers) in one query
    const questions = await PastQuestionItem.find({
      _id: { $in: questionIds },
      pastQuestion: pq._id,
      isActive: true,
    }).lean();

    const qMap = new Map(questions.map((q) => [String(q._id), q]));

    const gradedAnswers = [];
    let correctCount = 0;

    for (const a of answers) {
      const q = qMap.get(String(a.questionId));
      if (!q) continue; // ignore unknown question ids
      const isCorrect = a.selectedOption === q.correctOption;
      if (isCorrect) correctCount += 1;
      gradedAnswers.push({
        question: q._id,
        selectedOption: a.selectedOption || null,
        isCorrect,
      });
    }

    const totalQuestions = gradedAnswers.length;
    const scorePercent = totalQuestions
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;
    const passed = scorePercent >= (pq.passMark || 50);

    const attempt = await PastQuestionAttempt.create({
      pastQuestion: pq._id,
      guestName: String(guestName || "").trim().slice(0, 120),
      guestEmail: String(guestEmail || "").trim().toLowerCase().slice(0, 160),
      answers: gradedAnswers,
      totalQuestions,
      correctCount,
      scorePercent,
      passed,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
      submittedAt: new Date(),
      submissionKey: submissionKey || undefined,
    });

    await PastQuestion.updateOne(
      { _id: pq._id },
      { $inc: { totalAttempts: 1 } }
    );

    const payload = await buildResultPayload(pq, attempt.toObject());
    res.json({ success: true, data: payload });
  } catch (err) {
    console.error("Submit past question error:", err);
    res.status(500).json({ message: "Failed to submit attempt" });
  }
});

/* =========================================================
   GET FULL RESULT (public — by attempt id)
   GET /api/past-questions/attempts/:attemptId
========================================================= */
router.get("/attempts/:attemptId", async (req, res) => {
  try {
    const attempt = await PastQuestionAttempt.findById(req.params.attemptId).lean();
    if (!attempt) return res.status(404).json({ message: "Attempt not found" });

    const pq = await PastQuestion.findById(attempt.pastQuestion).lean();
    if (!pq || !pq.isPublished) {
      return res.status(404).json({ message: "Past question not found" });
    }

    const payload = await buildResultPayload(pq, attempt);
    res.json({ success: true, data: payload });
  } catch (err) {
    console.error("Get attempt error:", err);
    res.status(500).json({ message: "Failed to load result" });
  }
});

/* ---------------------------------------------------------
   Helper: build the result payload the student sees.
   Respects showAnswersAfterSubmit + showExplanations.
--------------------------------------------------------- */
async function buildResultPayload(pq, attempt) {
  const qIds = attempt.answers.map((a) => a.question);
  const questions = await PastQuestionItem.find({ _id: { $in: qIds } }).lean();
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  const answerMap = new Map(
    attempt.answers.map((a) => [String(a.question), a])
  );

  const detailed = attempt.answers
    .map((a) => {
      const q = qMap.get(String(a.question));
      if (!q) return null;
      return {
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOption: a.selectedOption,
        isCorrect: a.isCorrect,
        correctOption: pq.showAnswersAfterSubmit ? q.correctOption : undefined,
        explanation: pq.showExplanations ? q.explanation : undefined,
      };
    })
    .filter(Boolean);

  return {
    attemptId: attempt._id,
    pastQuestion: {
      _id: pq._id,
      title: pq.title,
      category: pq.category,
      subject: pq.subject,
      examYear: pq.examYear,
      passMark: pq.passMark,
      showAnswersAfterSubmit: pq.showAnswersAfterSubmit,
      showExplanations: pq.showExplanations,
    },
    guestName: attempt.guestName,
    guestEmail: attempt.guestEmail,
    totalQuestions: attempt.totalQuestions,
    correctCount: attempt.correctCount,
    scorePercent: attempt.scorePercent,
    passed: attempt.passed,
    timeSpentSeconds: attempt.timeSpentSeconds,
    submittedAt: attempt.submittedAt,
    answers: detailed,
  };
}

export default router;