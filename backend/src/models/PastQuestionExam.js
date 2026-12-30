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
    // e.g. "Nursing", "Medical", "Pharmacy", "Accounting" — free text so admin
    // isn't forced to create a Program document first.
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    // Optional link to an existing Program (if admin wants it)
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      default: null,
    },
    year: {
      type: Number,
      default: null,
    },
    // e.g. "NCLEX", "Final", "Mock", "Entrance"
    examType: {
      type: String,
      default: "General",
      trim: true,
    },
    durationMinutes: {
      type: Number,
      default: 0, // 0 = no timer
    },
    passMark: {
      type: Number,
      default: 50, // percentage
    },
    // Questions are embedded so a public exam can be served in ONE query
    // (fast, no populate overhead, safe to expose on public pages because
    // we strip correctAnswer before sending to the client).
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
          type: Number, // index into options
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
      default: true, // whether the public user sees correct answers + explanations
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

// Auto-generate a unique slug from title if not supplied
pastQuestionExamSchema.pre("save", async function (next) {
  if (!this.slug) {
    let base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (!base) base = "exam";
    let slug = base;
    let counter = 1;
    // eslint-disable-next-line no-await-in-loop
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${base}-${counter++}`;
    }
    this.slug = slug;
  }
  next();
});

// Virtual: total possible points
pastQuestionExamSchema.virtual("totalPoints").get(function () {
  return (this.questions || []).reduce((sum, q) => sum + (q.points || 1), 0);
});

export default mongoose.model("PastQuestionExam", pastQuestionExamSchema);