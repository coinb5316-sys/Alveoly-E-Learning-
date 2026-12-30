// src/models/PastQuestionAttempt.js
import mongoose from "mongoose";

const pastQuestionAttemptSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PastQuestionExam",
      required: true,
      index: true,
    },
    // Present if logged-in user; null for anonymous public visitors
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    // For anonymous visitors — a name/email they optionally provide
    guestName: { type: String, default: "" },
    guestEmail: { type: String, default: "" },
    // Answer snapshot: question index -> selected option index (-1 = skipped)
    answers: [
      {
        questionIndex: { type: Number, required: true },
        selectedOption: { type: Number, default: -1 },
      },
    ],
    score: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    timeSpentSeconds: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

pastQuestionAttemptSchema.index({ exam: 1, submittedAt: -1 });
pastQuestionAttemptSchema.index({ user: 1, submittedAt: -1 });

export default mongoose.model("PastQuestionAttempt", pastQuestionAttemptSchema);