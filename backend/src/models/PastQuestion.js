// models/PastQuestion.js
import mongoose from "mongoose";

const pastQuestionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    // e.g. "Nursing", "Medical", "Pharmacy", "Public Health"
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    // e.g. "NCLEX-RN", "Anatomy", "Pharmacology", "Fundamentals"
    subject: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    // e.g. "2023", "2022", "Mock Exam 1"
    examYear: {
      type: String,
      trim: true,
      default: "",
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    // Access control for public users
    isPublished: {
      type: Boolean,
      default: false,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    // Time limit in minutes (0 = no limit)
    timeLimit: {
      type: Number,
      default: 0,
    },
    // Passing score percentage
    passMark: {
      type: Number,
      default: 50,
    },
    // Number of questions shown per attempt (0 = all)
    questionsPerAttempt: {
      type: Number,
      default: 0,
    },
    // Shuffle questions on each attempt
    shuffleQuestions: {
      type: Boolean,
      default: false,
    },
    // Show correct answers after submission
    showAnswersAfterSubmit: {
      type: Boolean,
      default: true,
    },
    // Show explanations
    showExplanations: {
      type: Boolean,
      default: true,
    },
    totalAttempts: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

pastQuestionSchema.index({ category: 1, subject: 1, isPublished: 1 });
pastQuestionSchema.index({ title: "text", description: "text" });

export default mongoose.model("PastQuestion", pastQuestionSchema);