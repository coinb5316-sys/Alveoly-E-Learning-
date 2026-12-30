// models/PastQuestionAttempt.js
import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PastQuestionItem",
      required: true,
    },
    selectedOption: {
      type: String,
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const pastQuestionAttemptSchema = new mongoose.Schema(
  {
    pastQuestion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PastQuestion",
      required: true,
      index: true,
    },
    // For public (unauthenticated) users we still capture a name + email
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    guestName: {
      type: String,
      trim: true,
      default: "",
    },
    guestEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    // Snapshot so admin results survive question edits
    answers: [answerSchema],
    totalQuestions: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    scorePercent: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    timeSpentSeconds: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
    // Prevent duplicate submissions if client retries
    submissionKey: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

pastQuestionAttemptSchema.index({ pastQuestion: 1, submittedAt: -1 });
pastQuestionAttemptSchema.index({ guestEmail: 1, pastQuestion: 1 });

export default mongoose.model("PastQuestionAttempt", pastQuestionAttemptSchema);