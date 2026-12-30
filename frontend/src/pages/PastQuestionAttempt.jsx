// src/pages/PastQuestionAttempt.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import pastQuestionApi from "../api/pastQuestionApi";

export default function PastQuestionAttempt() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [pq, setPq] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [started, setStarted] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [answers, setAnswers] = useState({}); // { questionId: "A" }
  const [currentIdx, setCurrentIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const startTimeRef = useRef(null);
  const submissionKeyRef = useRef(
    `pq-${id}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  /* ---------- Load ---------- */
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await pastQuestionApi.getOne(id);
        if (!mounted) return;
        const data = res.data.data;
        setPq(data);
        let qs = data.questions || [];
        if (data.shuffleQuestions) qs = [...qs].sort(() => Math.random() - 0.5);
        if (data.questionsPerAttempt > 0 && data.questionsPerAttempt < qs.length) {
          qs = qs.slice(0, data.questionsPerAttempt);
        }
        setQuestions(qs);
        setSecondsLeft((data.timeLimit || 0) * 60);
      } catch (err) {
        toast.error("Failed to load past question");
        navigate("/past-questions");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id, navigate]);

  /* ---------- Timer ---------- */
  useEffect(() => {
    if (!started || !pq?.timeLimit || result) return;
    if (secondsLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, secondsLeft, result]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter(Boolean).length,
    [answers]
  );

  const handleSelect = (questionId, optionLabel) => {
    setAnswers((a) => ({ ...a, [questionId]: optionLabel }));
  };

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    if (!auto && answeredCount < questions.length) {
      const ok = window.confirm(
        `You have answered ${answeredCount} of ${questions.length} questions. Submit anyway?`
      );
      if (!ok) return;
    }

    setSubmitting(true);
    try {
      const payload = {
        answers: questions.map((q) => ({
          questionId: q._id,
          selectedOption: answers[q._id] || null,
        })),
        guestName,
        guestEmail,
        timeSpentSeconds: Math.floor((Date.now() - startTimeRef.current) / 1000),
        submissionKey: submissionKeyRef.current,
      };
      const res = await pastQuestionApi.submit(id, payload);
      setResult(res.data.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-14 w-14 border-b-2 border-purple-600" />
      </div>
    );
  }

  if (!pq) return null;

  /* ============================================================
     START SCREEN
  ============================================================ */
  if (!started && !result) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center px-4">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
            {pq.category} · {pq.subject}
          </span>
          <h1 className="text-2xl font-bold text-gray-900 mt-3 mb-2">{pq.title}</h1>
          {pq.description && <p className="text-gray-600 mb-6">{pq.description}</p>}

          <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
            <InfoStat label="Questions" value={questions.length} />
            <InfoStat label="Time Limit" value={pq.timeLimit ? `${pq.timeLimit} min` : "No limit"} />
            <InfoStat label="Pass Mark" value={`${pq.passMark}%`} />
            <InfoStat label="Year" value={pq.examYear || "—"} />
          </div>

          <div className="space-y-3 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Your Name <span className="text-gray-400">(optional)</span>
              </label>
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-gray-400">(optional — for your record)</span>
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <button
            onClick={() => {
              startTimeRef.current = Date.now();
              setStarted(true);
            }}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold py-3 rounded-lg hover:shadow-lg transition"
          >
            Start Now
          </button>
          <Link to="/past-questions" className="block text-center text-sm text-gray-500 mt-4 hover:text-gray-700">
            ← Back to list
          </Link>
        </div>
      </div>
    );
  }

  /* ============================================================
     RESULT SCREEN
  ============================================================ */
  if (result) {
    return <ResultView result={result} />;
  }

  /* ============================================================
     ACTIVE QUIZ
  ============================================================ */
  const current = questions[currentIdx];
  const selected = current ? answers[current._id] : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-900">{pq.title}</p>
            <p className="text-xs text-gray-500">
              Question {currentIdx + 1} of {questions.length} · Answered {answeredCount}
            </p>
          </div>
          {pq.timeLimit > 0 && (
            <div
              className={`px-4 py-1.5 rounded-lg font-mono text-sm font-bold ${
                secondsLeft < 60 ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-800"
              }`}
            >
              {formatTime(secondsLeft)}
            </div>
          )}
        </div>
        <div className="h-1 bg-gray-200">
          <div
            className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all"
            style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question area */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              {currentIdx + 1}. {current.questionText}
            </h2>

            <div className="space-y-3">
              {current.options.map((opt) => {
                const isSelected = selected === opt.label;
                return (
                  <button
                    key={opt.label}
                    onClick={() => handleSelect(current._id, opt.label)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition ${
                      isSelected
                        ? "border-purple-600 bg-purple-50"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-bold text-sm mr-3 ${
                        isSelected
                          ? "bg-purple-600 text-white"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-gray-800">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Nav */}
            <div className="flex items-center justify-between mt-8">
              <button
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => i - 1)}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium disabled:opacity-40"
              >
                ← Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="px-5 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700"
                >
                  Next →
                </button>
              ) : (
                <button
                  onClick={() => handleSubmit(false)}
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Exam"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question navigator */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sticky top-24">
            <p className="text-sm font-semibold text-gray-700 mb-3">Questions</p>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = !!answers[q._id];
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q._id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`aspect-square rounded-lg text-xs font-semibold transition ${
                      isCurrent
                        ? "bg-purple-600 text-white"
                        : answered
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="w-full mt-5 bg-green-600 text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Finish & Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Result view ---------------- */
function ResultView({ result }) {
  const { scorePercent, passed, correctCount, totalQuestions, answers, pastQuestion } = result;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Score card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center mb-8">
          <p className="text-sm text-gray-500 mb-2">{pastQuestion.title}</p>

          <div
            className={`inline-flex items-center justify-center w-32 h-32 rounded-full mb-4 ${
              passed ? "bg-green-100" : "bg-red-100"
            }`}
          >
            <span
              className={`text-4xl font-bold ${
                passed ? "text-green-700" : "text-red-700"
              }`}
            >
              {scorePercent}%
            </span>
          </div>

          <h1 className={`text-2xl font-bold mb-2 ${passed ? "text-green-700" : "text-red-700"}`}>
            {passed ? "🎉 Passed!" : "Not quite there yet"}
          </h1>
          <p className="text-gray-600">
            You answered <strong>{correctCount}</strong> out of <strong>{totalQuestions}</strong>{" "}
            questions correctly.
          </p>
          <p className="text-xs text-gray-400 mt-2">Pass mark: {pastQuestion.passMark}%</p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={`/past-questions/${pastQuestion._id}`}
              className="px-5 py-2.5 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700"
            >
              Try Again
            </Link>
            <Link
              to="/past-questions"
              className="px-5 py-2.5 rounded-lg border border-gray-300 font-semibold hover:bg-gray-50"
            >
              More Past Questions
            </Link>
          </div>
        </div>

        {/* Review */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Review Your Answers</h2>

          {answers.map((a, idx) => (
            <div
              key={a.questionId || idx}
              className={`bg-white rounded-2xl border p-5 ${
                a.isCorrect ? "border-green-200" : "border-red-200"
              }`}
            >
              <div className="flex items-start gap-3 mb-3">
                <span
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                    a.isCorrect ? "bg-green-600" : "bg-red-600"
                  }`}
                >
                  {idx + 1}
                </span>
                <p className="text-gray-900 font-medium">{a.questionText}</p>
              </div>

              <div className="pl-11 space-y-2">
                {a.options.map((opt) => {
                  const isSelected = a.selectedOption === opt.label;
                  const isCorrect = a.correctOption === opt.label;
                  let cls = "border-gray-200 bg-white";
                  if (isCorrect) cls = "border-green-500 bg-green-50";
                  else if (isSelected && !isCorrect) cls = "border-red-500 bg-red-50";

                  return (
                    <div
                      key={opt.label}
                      className={`flex items-start gap-3 p-3 rounded-lg border ${cls}`}
                    >
                      <span className="font-bold text-sm">{opt.label}.</span>
                      <span className="text-sm text-gray-800 flex-1">{opt.text}</span>
                      {isCorrect && (
                        <span className="text-green-700 text-xs font-semibold">Correct</span>
                      )}
                      {isSelected && !isCorrect && (
                        <span className="text-red-700 text-xs font-semibold">Your answer</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {a.explanation && (
                <div className="mt-4 pl-11">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                    <p className="text-xs font-semibold text-blue-800 mb-1">Explanation</p>
                    <p className="text-sm text-blue-900">{a.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InfoStat({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-base font-bold text-gray-900">{value}</p>
    </div>
  );
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}