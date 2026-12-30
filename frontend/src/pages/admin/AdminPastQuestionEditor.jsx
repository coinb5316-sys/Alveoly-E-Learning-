// src/pages/admin/AdminPastQuestionEditor.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Circle,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Tags,
} from "lucide-react";
import API from "../../api/axios";

const EMPTY_QUESTION = () => ({
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  explanation: "",
  points: 1,
});

/* ============================================================
   PAGE
============================================================ */

const AdminPastQuestionEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "", // populated from admin-managed categories
    year: "",
    examType: "General",
    durationMinutes: 0,
    passMark: 50,
    isPublished: false,
    showAnswersAfterSubmit: true,
    questions: [EMPTY_QUESTION()],
  });

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [collapsed, setCollapsed] = useState({});
  const [errorMsg, setErrorMsg] = useState("");

  /* ---------- load categories (always) ---------- */
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setCategoriesLoading(true);
        const res = await API.get("/past-questions/admin/categories");
        setCategories(res.data.categories || []);
      } catch (err) {
        console.error("Failed to load categories:", err);
        setCategories([]);
      } finally {
        setCategoriesLoading(false);
      }
    };
    loadCategories();
  }, []);

  /* ---------- load exam (edit mode) ---------- */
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
          category: d.category || "",
          year: d.year || "",
          examType: d.examType || "General",
          durationMinutes: d.durationMinutes || 0,
          passMark: d.passMark || 50,
          isPublished: Boolean(d.isPublished),
          showAnswersAfterSubmit:
            d.showAnswersAfterSubmit === undefined
              ? true
              : Boolean(d.showAnswersAfterSubmit),
          questions:
            d.questions?.length > 0
              ? d.questions.map((q) => ({
                  questionText: q.questionText,
                  options:
                    q.options?.length >= 2 ? q.options : ["", "", "", ""],
                  correctAnswer: q.correctAnswer ?? 0,
                  explanation: q.explanation || "",
                  points: q.points || 1,
                }))
              : [EMPTY_QUESTION()],
        });
        setDirty(false);
      } catch (err) {
        console.error(err);
        setErrorMsg("Failed to load exam. It may have been deleted.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  /* ---------- auto-select first category on create ---------- */
  useEffect(() => {
    if (isEdit) return;
    if (categoriesLoading) return;
    if (form.category) return; // already set
    const firstActive = categories.find((c) => c.isActive !== false);
    if (firstActive) {
      setForm((f) => ({ ...f, category: firstActive.name }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoriesLoading, categories]);

  /* ---------- form helpers ---------- */
  const set = (key, val) => {
    setForm((f) => ({ ...f, [key]: val }));
    setDirty(true);
  };

  const setQuestion = (qIdx, patch) => {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) =>
        i === qIdx ? { ...q, ...patch } : q
      ),
    }));
    setDirty(true);
  };

  const setOption = (qIdx, oIdx, val) => {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options: q.options.map((o, j) => (j === oIdx ? val : o)),
            }
          : q
      ),
    }));
    setDirty(true);
  };

  const addOption = (qIdx) => {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) =>
        i === qIdx ? { ...q, options: [...q.options, ""] } : q
      ),
    }));
    setDirty(true);
  };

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

  const addQuestion = () => {
    setForm((f) => ({ ...f, questions: [...f.questions, EMPTY_QUESTION()] }));
    setDirty(true);
  };

  const removeQuestion = (qIdx) => {
    if (form.questions.length <= 1)
      return alert("At least one question is required.");
    setForm((f) => ({
      ...f,
      questions: f.questions.filter((_, i) => i !== qIdx),
    }));
    setDirty(true);
  };

  const duplicateQuestion = (qIdx) => {
    const copy = JSON.parse(JSON.stringify(form.questions[qIdx]));
    setForm((f) => {
      const arr = [...f.questions];
      arr.splice(qIdx + 1, 0, copy);
      return { ...f, questions: arr };
    });
    setDirty(true);
  };

  const toggleCollapsed = (qIdx) => {
    setCollapsed((c) => ({ ...c, [qIdx]: !c[qIdx] }));
  };

  /* ---------- validation ---------- */
  const validate = () => {
    if (!form.title.trim()) return "Exam title is required.";
    if (!form.category.trim()) return "Please choose a category.";
    // If the selected category isn't in the admin list, treat it as unknown
    if (!categoriesLoading && categories.length > 0) {
      const found = categories.find((c) => c.name === form.category);
      if (!found) {
        return `The category "${form.category}" no longer exists. Please pick another.`;
      }
    }
    for (let i = 0; i < form.questions.length; i++) {
      const q = form.questions[i];
      if (!q.questionText.trim()) return `Question ${i + 1} needs text.`;
      const filled = q.options.filter((o) => o.trim() !== "");
      if (filled.length < 2)
        return `Question ${i + 1} needs at least 2 filled options.`;
      if (q.correctAnswer < 0 || q.correctAnswer >= q.options.length)
        return `Question ${i + 1} has an invalid correct-answer selection.`;
      if (!q.options[q.correctAnswer]?.trim())
        return `Question ${i + 1}: the correct-answer option is empty.`;
    }
    return null;
  };

  /* ---------- save ---------- */
  const handleSave = async () => {
    const err = validate();
    if (err) {
      setErrorMsg(err);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrorMsg("");

    const cleanedQuestions = form.questions.map((q) => ({
      questionText: q.questionText.trim(),
      options: q.options.map((o) => o.trim()),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation.trim(),
      points: Number(q.points) || 1,
    }));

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
      setErrorMsg(
        e.response?.data?.message || "Save failed. Please check your inputs."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const totalPoints = useMemo(
    () =>
      form.questions.reduce((sum, q) => sum + (Number(q.points) || 1), 0),
    [form.questions]
  );

  /* ---------- loading ---------- */
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-9 w-9 text-blue-500 animate-spin mb-3" />
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Loading exam...
        </p>
      </div>
    );
  }

  /* ============================================================
     RENDER
  ============================================================ */
  return (
    <div className="space-y-6 pb-24">
      {/* header */}
      <div>
        <button
          onClick={() => navigate("/admin/past-questions")}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to exams
        </button>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
          {isEdit ? "Edit Past-Question Exam" : "Create Past-Question Exam"}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          {isEdit
            ? "Update the exam details, questions, and options below."
            : "Fill in the details, then add your questions. Everything is saved together."}
        </p>
      </div>

      {/* error banner */}
      {errorMsg && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              Something needs your attention
            </p>
            <p className="text-sm text-red-600 dark:text-red-300 mt-0.5">
              {errorMsg}
            </p>
          </div>
        </div>
      )}

      {/* =====================================================
          META FORM
      ===================================================== */}
      <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-5">
          Exam Details
        </h2>

        <div className="space-y-4">
          <Field label="Title" required>
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className={inputCls}
              placeholder="e.g. NCLEX-RN Practice Set 1"
            />
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className={inputCls}
              placeholder="Short description that visitors will see on the list page"
            />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* ---------- Category select ---------- */}
            <Field label="Category" required>
              {categoriesLoading ? (
                <div className="flex items-center gap-2 h-[42px] px-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading categories...
                </div>
              ) : categories.length === 0 ? (
                <div className="rounded-lg border border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-950/30 p-3">
                  <p className="text-[12px] text-yellow-700 dark:text-yellow-400 leading-relaxed">
                    No categories exist yet.{" "}
                    <button
                      type="button"
                      onClick={() =>
                        navigate("/admin/past-questions/categories")
                      }
                      className="underline font-semibold hover:text-yellow-900 dark:hover:text-yellow-300"
                    >
                      Create one first
                    </button>
                    .
                  </p>
                </div>
              ) : (
                <select
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={inputCls}
                >
                  <option value="">— Select a category —</option>
                  {categories
                    .filter(
                      (c) => c.isActive !== false || c.name === form.category
                    )
                    .map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                        {c.isActive === false ? " (hidden)" : ""}
                      </option>
                    ))}
                </select>
              )}
            </Field>

            <Field label="Year">
              <input
                type="number"
                value={form.year}
                onChange={(e) => set("year", e.target.value)}
                className={inputCls}
                placeholder="2024"
              />
            </Field>
            <Field label="Exam type">
              <input
                value={form.examType}
                onChange={(e) => set("examType", e.target.value)}
                className={inputCls}
                placeholder="Mock / Final"
              />
            </Field>
            <Field label="Pass mark (%)">
              <input
                type="number"
                value={form.passMark}
                onChange={(e) => set("passMark", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          {/* small category helper hint */}
          {!categoriesLoading &&
            categories.length > 0 &&
            form.category && (
              <div className="flex items-start gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                <Tags className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-purple-500" />
                <span>
                  Need to rename or add a category?{" "}
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/admin/past-questions/categories")
                    }
                    className="underline font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                  >
                    Manage categories
                  </button>
                  .
                </span>
              </div>
            )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Field label="Duration (min · 0 = none)">
              <input
                type="number"
                value={form.durationMinutes}
                onChange={(e) => set("durationMinutes", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="pt-2 space-y-2.5">
            <Toggle
              label="Published (visible to public)"
              description="Off means only admins can see it."
              checked={form.isPublished}
              onChange={(v) => set("isPublished", v)}
            />
            <Toggle
              label="Show answers + explanations after submit"
              description="If off, students only see their score."
              checked={form.showAnswersAfterSubmit}
              onChange={(v) => set("showAnswersAfterSubmit", v)}
            />
          </div>
        </div>
      </section>

      {/* =====================================================
          QUESTIONS
      ===================================================== */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Questions
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {form.questions.length} question
              {form.questions.length !== 1 ? "s" : ""} ·{" "}
              {totalPoints} total point{totalPoints !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {form.questions.map((q, qIdx) => {
            const isCollapsed = collapsed[qIdx];
            return (
              <div
                key={qIdx}
                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden transition-all"
              >
                {/* question header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => toggleCollapsed(qIdx)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-[11px] font-bold text-blue-600 dark:text-blue-400 flex-shrink-0">
                      {qIdx + 1}
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {q.questionText.trim() || "Untitled question"}
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                    <IconBtn
                      title="Duplicate"
                      onClick={() => duplicateQuestion(qIdx)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      title="Remove question"
                      danger
                      onClick={() => removeQuestion(qIdx)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>

                {/* question body */}
                {!isCollapsed && (
                  <div className="p-5 space-y-4">
                    <Field label="Question text" required>
                      <textarea
                        value={q.questionText}
                        onChange={(e) =>
                          setQuestion(qIdx, { questionText: e.target.value })
                        }
                        rows={2}
                        placeholder="What is the question?"
                        className={inputCls}
                      />
                    </Field>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                        Options <span className="text-red-500">*</span>
                      </label>
                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = q.correctAnswer === oIdx;
                          return (
                            <div
                              key={oIdx}
                              className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                                isCorrect
                                  ? "border-green-300 dark:border-green-800 bg-green-50 dark:bg-green-950/30"
                                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setQuestion(qIdx, { correctAnswer: oIdx })
                                }
                                title="Mark as correct answer"
                                className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                                  isCorrect
                                    ? "bg-green-500 text-white"
                                    : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-green-100 dark:hover:bg-green-950/50"
                                }`}
                              >
                                {isCorrect ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  <Circle className="h-4 w-4" />
                                )}
                              </button>
                              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 w-5 flex-shrink-0">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              <input
                                value={opt}
                                onChange={(e) =>
                                  setOption(qIdx, oIdx, e.target.value)
                                }
                                placeholder={`Option ${String.fromCharCode(
                                  65 + oIdx
                                )}`}
                                className="flex-1 bg-transparent border-0 outline-none text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-0"
                              />
                              {q.options.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeOption(qIdx, oIdx)}
                                  title="Remove option"
                                  className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors flex-shrink-0"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => addOption(qIdx)}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                      >
                        <Plus className="h-3 w-3" /> Add option
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[1fr_120px] gap-3">
                      <Field label="Explanation (shown after submit)">
                        <textarea
                          value={q.explanation}
                          onChange={(e) =>
                            setQuestion(qIdx, { explanation: e.target.value })
                          }
                          rows={2}
                          className={inputCls}
                          placeholder="Why is the correct answer correct?"
                        />
                      </Field>
                      <Field label="Points">
                        <input
                          type="number"
                          min={1}
                          value={q.points}
                          onChange={(e) =>
                            setQuestion(qIdx, { points: e.target.value })
                          }
                          className={inputCls}
                        />
                      </Field>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={addQuestion}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 border border-dashed border-gray-300 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400 transition-all"
        >
          <Plus className="h-4 w-4" />
          Add question
        </button>
      </section>

      {/* =====================================================
          STICKY ACTION BAR
      ===================================================== */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center justify-between gap-3">
          <div className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
            {dirty ? (
              <span className="inline-flex items-center gap-1.5 text-yellow-600 dark:text-yellow-400">
                <AlertCircle className="h-3.5 w-3.5" />
                Unsaved changes
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                All changes saved
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => navigate("/admin/past-questions")}
              className="px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl disabled:opacity-50 transition-all"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEdit ? "Update exam" : "Create exam"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SHARED STYLES / COMPONENTS
============================================================ */

const inputCls =
  "w-full px-3 py-2.5 rounded-lg text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all";

const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const Toggle = ({ label, description, checked, onChange }) => (
  <label className="flex items-start gap-3 cursor-pointer group">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 rounded-full transition-colors mt-0.5 ${
        checked ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-700"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
          checked ? "translate-x-4 ml-0.5" : "translate-x-0.5"
        }`}
      />
    </button>
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
        {label}
      </p>
      {description && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {description}
        </p>
      )}
    </div>
  </label>
);

const IconBtn = ({ children, title, onClick, danger, disabled }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    disabled={disabled}
    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
      danger
        ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70"
        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400"
    }`}
  >
    {children}
  </button>
);

export default AdminPastQuestionEditor;