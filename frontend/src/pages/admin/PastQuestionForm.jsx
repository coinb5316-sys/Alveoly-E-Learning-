// src/pages/admin/PastQuestionForm.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import pastQuestionApi from "../../api/pastQuestionApi";

const EMPTY_META = {
  title: "",
  description: "",
  category: "Nursing",
  subject: "",
  examYear: "",
  difficulty: "medium",
  isPublished: false,
  isPremium: false,
  timeLimit: 0,
  passMark: 50,
  questionsPerAttempt: 0,
  shuffleQuestions: false,
  showAnswersAfterSubmit: true,
  showExplanations: true,
};

const EMPTY_QUESTION = {
  questionText: "",
  options: [
    { label: "A", text: "" },
    { label: "B", text: "" },
    { label: "C", text: "" },
    { label: "D", text: "" },
  ],
  correctOption: "A",
  explanation: "",
};

export default function PastQuestionForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [meta, setMeta] = useState(EMPTY_META);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [savingMeta, setSavingMeta] = useState(false);

  /* Load existing */
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await pastQuestionApi.adminGetOne(id);
        const data = res.data.data;
        setMeta({
          title: data.title,
          description: data.description || "",
          category: data.category,
          subject: data.subject,
          examYear: data.examYear || "",
          difficulty: data.difficulty || "medium",
          isPublished: !!data.isPublished,
          isPremium: !!data.isPremium,
          timeLimit: data.timeLimit || 0,
          passMark: data.passMark || 50,
          questionsPerAttempt: data.questionsPerAttempt || 0,
          shuffleQuestions: !!data.shuffleQuestions,
          showAnswersAfterSubmit: data.showAnswersAfterSubmit !== false,
          showExplanations: data.showExplanations !== false,
        });
        setQuestions(data.questions || []);
      } catch {
        toast.error("Failed to load");
        navigate("/admin/past-questions");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, navigate]);

  const saveMeta = async () => {
    if (!meta.title || !meta.category || !meta.subject) {
      return toast.error("Title, category and subject are required");
    }
    setSavingMeta(true);
    try {
      if (isEdit) {
        await pastQuestionApi.adminUpdate(id, meta);
        toast.success("Saved");
      } else {
        const res = await pastQuestionApi.adminCreate(meta);
        toast.success("Created — now add questions");
        navigate(`/admin/past-questions/${res.data.data._id}/edit`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Save failed");
    } finally {
      setSavingMeta(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Loading...</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Past Question Set" : "Create Past Question Set"}
      </h1>

      {/* ---------- Meta form ---------- */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Title *">
            <input
              value={meta.title}
              onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
              className="input"
              placeholder="e.g. NCLEX-RN 2023 Practice"
            />
          </Field>
          <Field label="Category *">
            <select
              value={meta.category}
              onChange={(e) => setMeta((m) => ({ ...m, category: e.target.value }))}
              className="input"
            >
              {["Nursing", "Medical", "Pharmacy", "Public Health", "Accounting", "Finance"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Subject *">
            <input
              value={meta.subject}
              onChange={(e) => setMeta((m) => ({ ...m, subject: e.target.value }))}
              className="input"
              placeholder="e.g. Anatomy"
            />
          </Field>
          <Field label="Exam Year">
            <input
              value={meta.examYear}
              onChange={(e) => setMeta((m) => ({ ...m, examYear: e.target.value }))}
              className="input"
              placeholder="e.g. 2023"
            />
          </Field>
          <Field label="Difficulty">
            <select
              value={meta.difficulty}
              onChange={(e) => setMeta((m) => ({ ...m, difficulty: e.target.value }))}
              className="input"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </Field>
          <Field label="Time Limit (min, 0 = none)">
            <input
              type="number"
              min="0"
              value={meta.timeLimit}
              onChange={(e) => setMeta((m) => ({ ...m, timeLimit: Number(e.target.value) }))}
              className="input"
            />
          </Field>
          <Field label="Pass Mark %">
            <input
              type="number"
              min="0"
              max="100"
              value={meta.passMark}
              onChange={(e) => setMeta((m) => ({ ...m, passMark: Number(e.target.value) }))}
              className="input"
            />
          </Field>
          <Field label="Questions Per Attempt (0 = all)">
            <input
              type="number"
              min="0"
              value={meta.questionsPerAttempt}
              onChange={(e) => setMeta((m) => ({ ...m, questionsPerAttempt: Number(e.target.value) }))}
              className="input"
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Description">
            <textarea
              rows={2}
              value={meta.description}
              onChange={(e) => setMeta((m) => ({ ...m, description: e.target.value }))}
              className="input"
              placeholder="Short description shown to students"
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-4 mt-4 text-sm">
          <Checkbox label="Published (visible to public)" value={meta.isPublished} onChange={(v) => setMeta((m) => ({ ...m, isPublished: v }))} />
          <Checkbox label="Premium" value={meta.isPremium} onChange={(v) => setMeta((m) => ({ ...m, isPremium: v }))} />
          <Checkbox label="Shuffle questions" value={meta.shuffleQuestions} onChange={(v) => setMeta((m) => ({ ...m, shuffleQuestions: v }))} />
          <Checkbox label="Show answers after submit" value={meta.showAnswersAfterSubmit} onChange={(v) => setMeta((m) => ({ ...m, showAnswersAfterSubmit: v }))} />
          <Checkbox label="Show explanations" value={meta.showExplanations} onChange={(v) => setMeta((m) => ({ ...m, showExplanations: v }))} />
        </div>

        <div className="mt-6">
          <button
            onClick={saveMeta}
            disabled={savingMeta}
            className="bg-purple-600 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {savingMeta ? "Saving..." : isEdit ? "Save Details" : "Create & Continue"}
          </button>
        </div>
      </div>

      {/* ---------- Questions builder (only when editing) ---------- */}
      {isEdit && (
        <QuestionsBuilder
          pastQuestionId={id}
          questions={questions}
          setQuestions={setQuestions}
        />
      )}
    </div>
  );
}

/* ---------------- Questions builder ---------------- */
function QuestionsBuilder({ pastQuestionId, questions, setQuestions }) {
  const [draft, setDraft] = useState(EMPTY_QUESTION);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const resetDraft = () => {
    setDraft(EMPTY_QUESTION);
    setEditingId(null);
  };

  const saveQuestion = async () => {
    if (!draft.questionText.trim()) return toast.error("Question text required");
    for (const o of draft.options) {
      if (!o.text.trim()) return toast.error(`Option ${o.label} is empty`);
    }
    setSaving(true);
    try {
      if (editingId) {
        const res = await pastQuestionApi.adminUpdateQuestion(
          pastQuestionId,
          editingId,
          draft
        );
        setQuestions((qs) => qs.map((q) => (q._id === editingId ? res.data.data : q)));
        toast.success("Question updated");
      } else {
        const res = await pastQuestionApi.adminAddQuestion(pastQuestionId, draft);
        setQuestions((qs) => [...qs, res.data.data]);
        toast.success("Question added");
      }
      resetDraft();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (qid) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      await pastQuestionApi.adminDeleteQuestion(pastQuestionId, qid);
      setQuestions((qs) => qs.filter((q) => q._id !== qid));
      toast.success("Deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  const editQuestion = (q) => {
    setEditingId(q._id);
    setDraft({
      questionText: q.questionText,
      options: q.options,
      correctOption: q.correctOption,
      explanation: q.explanation || "",
    });
    window.scrollTo({ top: 400, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      {/* Existing questions */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">
          Questions ({questions.length})
        </h2>
        {questions.length === 0 ? (
          <p className="text-gray-500 text-sm">No questions yet. Add one below.</p>
        ) : (
          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div key={q._id} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-gray-900 flex-1">
                    {idx + 1}. {q.questionText}
                  </p>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => editQuestion(q)}
                      className="text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteQuestion(q._id)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {q.options.map((o) => (
                    <span
                      key={o.label}
                      className={`px-2 py-1 rounded ${
                        o.label === q.correctOption
                          ? "bg-green-100 text-green-800 font-semibold"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {o.label}. {o.text}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / edit draft */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">
          {editingId ? "Edit Question" : "Add New Question"}
        </h2>

        <Field label="Question Text *">
          <textarea
            rows={2}
            value={draft.questionText}
            onChange={(e) => setDraft((d) => ({ ...d, questionText: e.target.value }))}
            className="input"
          />
        </Field>

        <div className="mt-4 space-y-2">
          <label className="block text-sm font-medium text-gray-700">Options *</label>
          {draft.options.map((o, idx) => (
            <div key={o.label} className="flex items-center gap-2">
              <span className="w-7 font-bold text-gray-700">{o.label}</span>
              <input
                value={o.text}
                onChange={(e) =>
                  setDraft((d) => {
                    const next = [...d.options];
                    next[idx] = { ...next[idx], text: e.target.value };
                    return { ...d, options: next };
                  })
                }
                className="input flex-1"
                placeholder={`Option ${o.label}`}
              />
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="radio"
                  name="correct"
                  checked={draft.correctOption === o.label}
                  onChange={() => setDraft((d) => ({ ...d, correctOption: o.label }))}
                />
                Correct
              </label>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <Field label="Explanation (optional)">
            <textarea
              rows={2}
              value={draft.explanation}
              onChange={(e) => setDraft((d) => ({ ...d, explanation: e.target.value }))}
              className="input"
              placeholder="Explain why the correct answer is right..."
            />
          </Field>
        </div>

        <div className="mt-4 flex gap-3">
          <button
            onClick={saveQuestion}
            disabled={saving}
            className="bg-purple-600 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update Question" : "Add Question"}
          </button>
          {editingId && (
            <button
              onClick={resetDraft}
              className="px-5 py-2.5 rounded-lg border border-gray-300 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Small helpers ---------------- */
function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

function Checkbox({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}