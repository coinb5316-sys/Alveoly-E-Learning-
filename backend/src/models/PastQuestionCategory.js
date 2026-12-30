// src/models/PastQuestionCategory.js
import mongoose from "mongoose";

const pastQuestionCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    order: {
      type: Number,
      default: 0, // lower = shown first
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model(
  "PastQuestionCategory",
  pastQuestionCategorySchema
);