// src/models/PastQuestionExam.js
import mongoose from "mongoose";

const pastQuestionExamSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Exam title is required"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      default: null,
    },
    year: {
      type: Number,
      default: null,
    },
    examType: {
      type: String,
      default: "General",
      trim: true,
    },
    durationMinutes: {
      type: Number,
      default: 0,
    },
    passMark: {
      type: Number,
      default: 50,
    },
    questions: [
      {
        questionText: {
          type: String,
          required: true,
          trim: true,
        },
        options: {
          type: [String],
          validate: {
            validator: (v) => Array.isArray(v) && v.length >= 2,
            message: "A question needs at least 2 options",
          },
          required: true,
        },
        correctAnswer: {
          type: Number,
          required: true,
          min: 0,
        },
        explanation: {
          type: String,
          default: "",
        },
        points: {
          type: Number,
          default: 1,
          min: 1,
        },
      },
    ],
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    showAnswersAfterSubmit: {
      type: Boolean,
      default: true,
    },
    attemptsCount: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

/* -------------------------------------------------------------
   ✅ FIXED: async pre-save hook — NO `next` parameter.
   In Mongoose, async middleware resolves/rejects automatically;
   calling next() inside an async hook is what produces
   "next is not a function".
------------------------------------------------------------- */
pastQuestionExamSchema.pre("save", async function () {
  if (this.slug) return; // already set — nothing to do

  const base =
    (this.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "exam";

  let slug = base;
  let counter = 1;

  // Find a unique slug. `this.constructor` is the model itself.
  // Exclude the current document when updating an existing one.
  while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
    slug = `${base}-${counter++}`;
  }

  this.slug = slug;
});

pastQuestionExamSchema.virtual("totalPoints").get(function () {
  return (this.questions || []).reduce((sum, q) => sum + (q.points || 1), 0);
});

export default mongoose.model("PastQuestionExam", pastQuestionExamSchema);