// src/pages/admin/AdminPastQuestionEditor.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaPlus, FaTrash, FaSave, FaArrowLeft } from "react-icons/fa";
import API from "../../api/axios";

const EMPTY_QUESTION = () => ({
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  explanation: "",
  points: 1,
});

const AdminPastQuestionEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Nursing",
    year: "",
    examType: "General",
    durationMinutes: 0,
    passMark: 50,
    isPublished: false,
    showAnswersAfterSubmit: true,
    questions: [EMPTY_QUESTION()],
  });
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await API.get(`/past-questions/admin/${id}`);
        const d = res.data;
        setForm({
          title: d.title || "",
          description: d.description || "",
          category: d.category || "Nursing",
          year: d.year || "",
          examType: d.examType || "General",
          durationMinutes: d.durationMinutes || 0,
          passMark: d.passMark || 50,
          isPublished: Boolean(d.isPublished),
          showAnswersAfterSubmit:
            d.showAnswersAfterSubmit === undefined ? true : Boolean(d.showAnswersAfterSubmit),
          questions:
            d.questions?.length > 0
              ? d.questions.map((q) => ({
                  questionText: q.questionText,
                  options: q.options?.length >= 2 ? q.options : ["", "", "", ""],
                  correctAnswer: q.correctAnswer ?? 0,
                  explanation: q.explanation || "",
                  points: q.points || 1,
                }))
              : [EMPTY_QUESTION()],
        });
      } catch (err) {
        console.error(err);
        alert("Failed to load exam");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const setQuestion = (qIdx, patch) =>
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) => (i === qIdx ? { ...q, ...patch } : q)),
    }));

  const setOption = (qIdx, oIdx, val) =>
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) =>
        i === qIdx
          ? { ...q, options: q.options.map((o, j) => (j === oIdx ? val : o)) }
          : q
      ),
    }));

  const addOption = (qIdx) =>
    setQuestion(qIdx, {
      options: [...form.questions[qIdx].options, ""],
    });

  const removeOption = (qIdx, oIdx) => {
    const q = form.questions[qIdx];
    if (q.options.length <= 2) return alert("A question needs at least 2 options.");
    const newOptions = q.options.filter((_, i) => i !== oIdx);
    const newCorrect =
      q.correctAnswer === oIdx
        ? 0
        : q.correctAnswer > oIdx
        ? q.correctAnswer - 1
        : q.correctAnswer;
    setQuestion(qIdx, { options: newOptions, correctAnswer: newCorrect });
  };

  const addQuestion = () =>
    setForm((f) => ({ ...f, questions: [...f.questions, EMPTY_QUESTION()] }));

  const removeQuestion = (qIdx) => {
    if (form.questions.length <= 1) return alert("At least one question required.");
    setForm((f) => ({
      ...f,
      questions: f.questions.filter((_, i) => i !== qIdx),
    }));
  };

  const validate = () => {
    if (!form.title.trim()) return "Title is required";
    if (!form.category.trim()) return "Category is required";
    for (let i = 0; i < form.questions.length; i++) {
      const q = form.questions[i];
      if (!q.questionText.trim()) return `Question ${i + 1} needs text`;
      const cleanOpts = q.options.filter((o) => o.trim() !== "");
      if (cleanOpts.length < 2)
        return `Question ${i + 1} needs at least 2 filled options`;
      if (q.correctAnswer < 0 || q.correctAnswer >= q.options.length)
        return `Question ${i + 1} has an invalid correct-answer selection`;
      if (!q.options[q.correctAnswer]?.trim())
        return `Question ${i + 1}: the selected correct answer option is empty`;
    }
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) return alert(err);

    // Trim empty trailing options and re-map correctAnswer if needed
    const cleanedQuestions = form.questions.map((q) => {
      // Keep original length so correctAnswer index remains valid.
      // We only reject if the correct answer index points to empty text.
      return {
        questionText: q.questionText.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation.trim(),
        points: Number(q.points) || 1,
      };
    });

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      year: form.year ? Number(form.year) : null,
      examType: form.examType || "General",
      durationMinutes: Number(form.durationMinutes) || 0,
      passMark: Number(form.passMark) || 50,
      isPublished: form.isPublished,
      showAnswersAfterSubmit: form.showAnswersAfterSubmit,
      questions: cleanedQuestions,
    };

    try {
      setSaving(true);
      if (isEdit) {
        await API.put(`/past-questions/admin/${id}`, payload);
      } else {
        await API.post("/past-questions/admin", payload);
      }
      navigate("/admin/past-questions");
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-gray-500">Loading...</div>;
  }

  return (
    <div className="p-6 max-w-4xl">
      <button
        onClick={() => navigate("/admin/past-questions")}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#1687df] mb-4"
      >
        <FaArrowLeft className="text-xs" /> Back to exams
      </button>

      <h1 className="text-2xl font-semibold text-[#17364d] mb-6">
        {isEdit ? "Edit Past-Question Exam" : "Create Past-Question Exam"}
      </h1>

      {/* Meta */}
      <div className="bg-white border border-gray-100 rounded-xl p-5 mb-5 space-y-4">
        <Field label="Title *">
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className="input"
            placeholder="e.g. NCLEX-RN Practice Set 1"
          />
        </Field>
        <Field label="Description">
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={2}
            className="input"
            placeholder="Short description that visitors will see"
          />
        </Field>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="Category *">
            <input
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className="input"
              placeholder="Nursing"
            />
          </Field>
          <Field label="Year">
            <input
              type="number"
              value={form.year}
              onChange={(e) => set("year", e.target.value)}
              className="input"
              placeholder="2024"
            />
          </Field>
          <Field label="Exam type">
            <input
              value={form.examType}
              onChange={(e) => set("examType", e.target.value)}
              className="input"
              placeholder="Mock / Final"
            />
          </Field>
          <Field label="Pass mark (%)">
            <input
              type="number"
              value={form.passMark}
              onChange={(e) => set("passMark", e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="Duration (min, 0 = none)">
            <input
              type="number"
              value={form.durationMinutes}
              onChange={(e) => set("durationMinutes", e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <Toggle
            label="Published (visible to public)"
            checked={form.isPublished}
            onChange={(v) => set("isPublished", v)}
          />
          <Toggle
            label="Show answers + explanations after submit"
            checked={form.showAnswersAfterSubmit}
            onChange={(v) => set("showAnswersAfterSubmit", v)}
          />
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {form.questions.map((q, qIdx) => (
          <div key={qIdx} className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#17364d]">
                Question {qIdx + 1}
              </h3>
              <button
                onClick={() => removeQuestion(qIdx)}
                className="text-red-500 text-xs inline-flex items-center gap-1"
              >
                <FaTrash /> Remove
              </button>
            </div>

            <textarea
              value={q.questionText}
              onChange={(e) => setQuestion(qIdx, { questionText: e.target.value })}
              rows={2}
              placeholder="Question text"
              className="input mb-3"
            />

            <div className="space-y-2 mb-2">
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={q.correctAnswer === oIdx}
                    onChange={() => setQuestion(qIdx, { correctAnswer: oIdx })}
                    className="accent-[#1687df]"
                    title="Mark as correct answer"
                  />
                  <span className="text-xs text-gray-400 w-5">
                    {String.fromCharCode(65 + oIdx)}.
                  </span>
                  <input
                    value={opt}
                    onChange={(e) => setOption(qIdx, oIdx, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                    className="input flex-1"
                  />
                  {q.options.length > 2 && (
                    <button
                      onClick={() => removeOption(qIdx, oIdx)}
                      className="text-gray-400 hover:text-red-500"
                      title="Remove option"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => addOption(qIdx)}
              className="text-[#1687df] text-xs inline-flex items-center gap-1 mb-3"
            >
              <FaPlus className="text-[10px]" /> Add option
            </button>

            <Field label="Explanation (shown after submit)">
              <textarea
                value={q.explanation}
                onChange={(e) => setQuestion(qIdx, { explanation: e.target.value })}
                rows={2}
                className="input"
                placeholder="Why is the correct answer correct?"
              />
            </Field>
          </div>
        ))}
      </div>

      <button
        onClick={addQuestion}
        className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm bg-gray-100 text-[#17364d] font-medium hover:bg-gray-200"
      >
        <FaPlus /> Add Question
      </button>

      {/* Save */}
      <div className="mt-8 flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm bg-[#1687df] text-white font-semibold hover:bg-[#0d76c8] disabled:opacity-50"
        >
          <FaSave /> {saving ? "Saving..." : isEdit ? "Update Exam" : "Create Exam"}
        </button>
        <button
          onClick={() => navigate("/admin/past-questions")}
          className="px-5 py-2.5 rounded-lg text-sm border border-gray-200"
        >
          Cancel
        </button>
      </div>

      {/* tiny shared styling */}
      <style>{`
        .input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 13px;
          outline: none;
        }
        .input:focus { border-color: #1687df; }
      `}</style>
    </div>
  );
};

const Field = ({ label, children }) => (
  <div>
    <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
      {label}
    </label>
    {children}
  </div>
);

const Toggle = ({ label, checked, onChange }) => (
  <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="accent-[#1687df]"
    />
    {label}
  </label>
);

export default AdminPastQuestionEditor;