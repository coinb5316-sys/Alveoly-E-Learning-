// src/pages/PastQuestionTake.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaArrowLeft,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaRedo,
  FaChevronLeft,
  FaChevronRight,
  FaFlag,
  FaListUl,
} from "react-icons/fa";
import API from "../api/axios";

const PastQuestionTake = () => {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [current, setCurrent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [showNav, setShowNav] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(null);
  const startTimeRef = useRef(Date.now());

  /* ---------- load ---------- */
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await API.get(`/past-questions/public/${idOrSlug}`);
        setExam(res.data);
        if (res.data.durationMinutes > 0) {
          setSecondsLeft(res.data.durationMinutes * 60);
        }
        startTimeRef.current = Date.now();
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load exam");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [idOrSlug]);

  /* ---------- timer ---------- */
  useEffect(() => {
    if (secondsLeft === null || result) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const t = setInterval(
      () => setSecondsLeft((s) => (s === null ? null : s - 1)),
      1000
    );
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, result]);

  const formatTime = (s) => {
    if (s === null) return "";
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const selectOption = (qIdx, oIdx) => {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
  };

  const toggleFlag = (qIdx) => {
    setFlagged((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }));
  };

  const answeredCount = useMemo(
    () => Object.keys(answers).length,
    [answers]
  );
  const totalQ = exam?.questions?.length || 0;
  const progressPct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;

  /* ---------- submit ---------- */
  const handleSubmit = async () => {
    if (submitting || result) return;
    setSubmitting(true);
    try {
      const payloadAnswers = (exam.questions || []).map((_, idx) => ({
        questionIndex: idx,
        selectedOption: answers[idx] !== undefined ? answers[idx] : -1,
      }));
      const timeSpentSeconds = Math.round(
        (Date.now() - startTimeRef.current) / 1000
      );

      const res = await API.post(
        `/past-questions/public/${idOrSlug}/submit`,
        {
          answers: payloadAnswers,
          guestName,
          guestEmail,
          timeSpentSeconds,
        }
      );
      setResult(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message || "Failed to submit. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setAnswers({});
    setFlagged({});
    setCurrent(0);
    setResult(null);
    startTimeRef.current = Date.now();
    if (exam?.durationMinutes > 0) setSecondsLeft(exam.durationMinutes * 60);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ---------- loading state ---------- */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <TopBar onBack={() => navigate("/past-questions")} />
        <div className="max-w-[900px] mx-auto px-6 py-24 text-center">
          <div className="w-10 h-10 mx-auto border-2 border-gray-200 border-t-[#1687df] rounded-full animate-spin mb-4" />
          <p className="text-[13px] text-gray-500">Loading exam…</p>
        </div>
      </div>
    );
  }

  /* ---------- error state ---------- */
  if (error || !exam) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <TopBar onBack={() => navigate("/past-questions")} />
        <div className="max-w-[900px] mx-auto px-6 py-24 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-50 flex items-center justify-center mb-4">
            <FaTimesCircle className="text-red-400 text-xl" />
          </div>
          <h1 className="text-[18px] font-semibold text-gray-800 mb-2">
            Exam not found
          </h1>
          <p className="text-[13px] text-gray-500 mb-6">{error}</p>
          <button
            onClick={() => navigate("/past-questions")}
            className="inline-flex items-center gap-2 bg-[#1687df] hover:bg-[#0d76c8] text-white px-5 py-2.5 rounded-lg text-[13px] font-medium transition-colors"
          >
            <FaArrowLeft className="text-[11px]" /> Back to Past Questions
          </button>
        </div>
      </div>
    );
  }

  /* ============================================================
     MAIN EXAM ROOM
  ============================================================ */
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1f2937] pb-24">
      <TopBar
        onBack={() => navigate("/past-questions")}
        title={exam.title}
        category={exam.category}
        timeLeft={secondsLeft !== null && !result ? formatTime(secondsLeft) : null}
        timerDanger={secondsLeft !== null && secondsLeft <= 60 && !result}
      />

      <div className="max-w-[900px] mx-auto px-6 py-8">
        {!result ? (
          <>
            {/* progress bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-[11px] text-gray-500 mb-2">
                <span>
                  Question <span className="font-semibold text-[#0c2234]">{current + 1}</span>{" "}
                  of {totalQ}
                </span>
                <span>
                  {answeredCount} answered · {progressPct}%
                </span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35 }}
                  className="h-full bg-gradient-to-r from-[#1687df] to-[#0d76c8] rounded-full"
                />
              </div>
            </div>

            {/* question navigator toggle */}
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold">
                Question
              </p>
              <button
                onClick={() => setShowNav((s) => !s)}
                className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 hover:text-[#1687df] transition-colors"
              >
                <FaListUl className="text-[10px]" />
                {showNav ? "Hide navigator" : "Show navigator"}
              </button>
            </div>

            <AnimatePresence>
              {showNav && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mb-4"
                >
                  <div className="bg-white rounded-xl border border-gray-100 p-3 flex flex-wrap gap-1.5">
                    {exam.questions.map((_, i) => {
                      const answered = answers[i] !== undefined;
                      const isFlag = flagged[i];
                      return (
                        <button
                          key={i}
                          onClick={() => setCurrent(i)}
                          className={`w-8 h-8 rounded-md text-[11px] font-semibold transition-all relative ${
                            i === current
                              ? "bg-[#1687df] text-white shadow-sm"
                              : answered
                              ? "bg-[#1687df]/15 text-[#1687df] hover:bg-[#1687df]/25"
                              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                          }`}
                        >
                          {i + 1}
                          {isFlag && (
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-orange-500 rounded-full" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* question card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8"
              >
                {/* flag button */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1687df]">
                    Question {current + 1}
                  </span>
                  <button
                    onClick={() => toggleFlag(current)}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md transition-colors ${
                      flagged[current]
                        ? "bg-orange-50 text-orange-600"
                        : "text-gray-400 hover:text-orange-500 hover:bg-orange-50"
                    }`}
                  >
                    <FaFlag className="text-[9px]" />
                    {flagged[current] ? "Flagged" : "Flag for review"}
                  </button>
                </div>

                <p className="text-[15px] md:text-[17px] font-medium text-[#0c2234] leading-relaxed">
                  {exam.questions[current].questionText}
                </p>

                <div className="mt-6 space-y-2.5">
                  {exam.questions[current].options.map((opt, oIdx) => {
                    const selected = answers[current] === oIdx;
                    const letter = String.fromCharCode(65 + oIdx);
                    return (
                      <button
                        key={oIdx}
                        onClick={() => selectOption(current, oIdx)}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border text-[14px] transition-all flex items-start gap-3 ${
                          selected
                            ? "border-[#1687df] bg-[#1687df]/5 shadow-sm"
                            : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        <span
                          className={`flex-shrink-0 w-7 h-7 rounded-full text-[12px] font-bold flex items-center justify-center transition-colors ${
                            selected
                              ? "bg-[#1687df] text-white"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {letter}
                        </span>
                        <span
                          className={`flex-1 pt-1 leading-relaxed ${
                            selected
                              ? "text-[#0c2234] font-medium"
                              : "text-gray-700"
                          }`}
                        >
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* prev / next */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-medium bg-white border border-gray-200 text-gray-700 disabled:opacity-40 hover:border-gray-300 transition-colors"
              >
                <FaChevronLeft className="text-[10px]" />
                Previous
              </button>

              {current < totalQ - 1 && (
                <button
                  onClick={() =>
                    setCurrent((c) => Math.min(totalQ - 1, c + 1))
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[13px] font-medium bg-[#1687df] hover:bg-[#0d76c8] text-white transition-colors"
                >
                  Next
                  <FaChevronRight className="text-[10px]" />
                </button>
              )}
            </div>

            {/* optional guest info */}
            <div className="mt-8 bg-white rounded-2xl border border-gray-100 p-5">
              <p className="text-[12px] font-semibold text-[#0c2234] mb-1">
                Your name (optional)
              </p>
              <p className="text-[11px] text-gray-500 mb-3">
                Used only to label your result record. You can skip this.
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Ama Mensah"
                  className="px-3 py-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#1687df] focus:ring-2 focus:ring-[#1687df]/10 transition-all"
                />
                <input
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="px-3 py-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#1687df] focus:ring-2 focus:ring-[#1687df]/10 transition-all"
                />
              </div>
            </div>
          </>
        ) : (
          /* ============================================================
             RESULT VIEW
          ============================================================ */
          <ResultView
            exam={exam}
            result={result}
            onRestart={restart}
            onBack={() => navigate("/past-questions")}
          />
        )}
      </div>

      {/* =====================================================
          STICKY BOTTOM ACTION BAR — ONE submit button only
      ===================================================== */}
      {!result && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200">
          <div className="max-w-[900px] mx-auto px-6 py-3 flex items-center justify-between gap-3">
            <div className="text-[11px] text-gray-500 hidden sm:block">
              {answeredCount === totalQ ? (
                <span className="text-green-600 font-medium inline-flex items-center gap-1.5">
                  <FaCheckCircle className="text-[11px]" /> All questions answered
                </span>
              ) : (
                <>
                  <span className="font-semibold text-[#0c2234]">
                    {totalQ - answeredCount}
                  </span>{" "}
                  unanswered
                </>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-[13px] font-semibold bg-[#f7c928] hover:bg-[#eab900] text-[#222] disabled:opacity-50 transition-colors"
            >
              {submitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#222]/30 border-t-[#222] rounded-full animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit exam"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================
   TOP BAR (replaces Navbar on this page)
============================================================ */

const TopBar = ({ onBack, title, category, timeLeft, timerDanger }) => (
  <div className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200">
    <div className="max-w-[900px] mx-auto px-6 py-3 flex items-center justify-between gap-3">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-600 hover:text-[#1687df] transition-colors"
      >
        <FaArrowLeft className="text-[11px]" />
        <span className="hidden sm:inline">Back</span>
      </button>

      <div className="flex-1 min-w-0 text-center">
        {title ? (
          <>
            <p className="text-[13px] font-semibold text-[#0c2234] truncate">
              {title}
            </p>
            {category && (
              <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                {category}
              </p>
            )}
          </>
        ) : (
          <p className="text-[13px] font-semibold text-[#0c2234]">
            Past Questions
          </p>
        )}
      </div>

      {timeLeft ? (
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-semibold ${
            timerDanger
              ? "bg-red-50 text-red-600"
              : "bg-[#1687df]/10 text-[#1687df]"
          }`}
        >
          <FaClock className="text-[10px]" />
          {timeLeft}
        </div>
      ) : (
        <div className="w-10" />
      )}
    </div>
  </div>
);

/* ============================================================
   RESULT VIEW
============================================================ */

const ResultView = ({ exam, result, onRestart, onBack }) => {
  const passed = result.passed;
  const pct = Math.round(result.percentage);

  // score ring geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* hero result */}
      <div
        className={`rounded-2xl p-6 md:p-8 border ${
          passed
            ? "bg-gradient-to-br from-green-50 to-white border-green-200"
            : "bg-gradient-to-br from-red-50 to-white border-red-200"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          {/* score ring */}
          <div className="relative mx-auto md:mx-0 flex-shrink-0">
            <svg width="128" height="128" className="-rotate-90">
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke="#e5e7eb"
                strokeWidth="10"
                fill="none"
              />
              <motion.circle
                cx="64"
                cy="64"
                r={radius}
                stroke={passed ? "#10b981" : "#ef4444"}
                strokeWidth="10"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[26px] font-bold text-[#0c2234] leading-none">
                {pct}%
              </span>
              <span className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider">
                Score
              </span>
            </div>
          </div>

          {/* copy */}
          <div className="flex-1 text-center md:text-left">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide mb-3 ${
                passed
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-600"
              }`}
            >
              {passed ? (
                <FaCheckCircle className="text-[10px]" />
              ) : (
                <FaTimesCircle className="text-[10px]" />
              )}
              {passed ? "Passed" : "Not yet"}
            </div>
            <h2 className="text-[22px] md:text-[26px] font-semibold text-[#0c2234] leading-tight">
              {passed
                ? "Great work — you passed this exam."
                : "Good effort — keep practising."}
            </h2>
            <p className="text-[13px] text-gray-500 mt-2">
              You scored{" "}
              <span className="font-semibold text-[#0c2234]">
                {result.score}/{result.totalPoints}
              </span>{" "}
              points · Pass mark is{" "}
              <span className="font-semibold text-[#0c2234]">
                {result.passMark}%
              </span>
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5 justify-center md:justify-start">
              <button
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[13px] font-semibold bg-[#1687df] hover:bg-[#0d76c8] text-white transition-colors"
              >
                <FaRedo className="text-[10px]" />
                Try again
              </button>
              <button
                onClick={onBack}
                className="px-5 py-2.5 rounded-lg text-[13px] font-medium bg-white border border-gray-200 text-gray-700 hover:border-gray-300 transition-colors"
              >
                Back to list
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* review */}
      {result.review && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold text-[#0c2234]">
              Answer review
            </h3>
            <span className="text-[11px] text-gray-400">
              {result.review.length} questions
            </span>
          </div>

          <div className="space-y-4">
            {result.review.map((r) => (
              <ReviewCard key={r.questionIndex} r={r} />
            ))}
          </div>
        </div>
      )}

      {!result.showAnswersAfterSubmit && (
        <p className="text-[12px] text-gray-500 text-center bg-white border border-gray-100 rounded-xl py-4">
          Answer review is disabled for this exam. Your score has been recorded.
        </p>
      )}
    </motion.div>
  );
};

const ReviewCard = ({ r }) => (
  <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
    <div className="flex items-start gap-3">
      <span
        className={`mt-0.5 shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-bold ${
          r.isCorrect ? "bg-green-500" : "bg-red-500"
        }`}
      >
        {r.isCorrect ? "✓" : "✗"}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-[#0c2234] mb-3">
          {r.questionIndex + 1}. {r.questionText}
        </p>
        <div className="space-y-1.5">
          {r.options.map((opt, oIdx) => {
            const isCorrect = oIdx === r.correctAnswer;
            const isSelected = oIdx === r.selectedOption;
            return (
              <div
                key={oIdx}
                className={`px-3 py-2 rounded-lg text-[13px] border flex items-start gap-2 ${
                  isCorrect
                    ? "border-green-300 bg-green-50 text-green-800"
                    : isSelected
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-gray-100 text-gray-600"
                }`}
              >
                <span className="font-semibold flex-shrink-0">
                  {String.fromCharCode(65 + oIdx)}.
                </span>
                <span className="flex-1">{opt}</span>
                {isCorrect && (
                  <span className="text-[10px] font-bold uppercase flex-shrink-0">
                    Correct
                  </span>
                )}
                {isSelected && !isCorrect && (
                  <span className="text-[10px] font-bold uppercase flex-shrink-0">
                    Yours
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {r.explanation && (
          <div className="mt-3 bg-[#f8fafc] rounded-lg p-3 border border-gray-100">
            <p className="text-[11px] font-semibold text-[#0c2234] uppercase tracking-wide mb-1">
              Explanation
            </p>
            <p className="text-[12px] text-gray-600 leading-relaxed">
              {r.explanation}
            </p>
          </div>
        )}
      </div>
    </div>
  </div>
);

export default PastQuestionTake;