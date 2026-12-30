// src/pages/PastQuestionTake.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaArrowLeft, FaClock, FaCheckCircle, FaTimesCircle, FaRedo } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import API from "../api/axios";

const PastQuestionTake = () => {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [answers, setAnswers] = useState({}); // questionIndex -> optionIndex
  const [current, setCurrent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  const [secondsLeft, setSecondsLeft] = useState(null);
  const startTimeRef = useRef(Date.now());

  /* ---------- Load exam ---------- */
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

  /* ---------- Timer ---------- */
  useEffect(() => {
    if (secondsLeft === null || result) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const t = setInterval(() => setSecondsLeft((s) => (s === null ? null : s - 1)), 1000);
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
    if (result) return; // locked after submit
    setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
  };

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  /* ---------- Submit ---------- */
  const handleSubmit = async () => {
    if (submitting || result) return;
    setSubmitting(true);
    try {
      const payloadAnswers = (exam.questions || []).map((_, idx) => ({
        questionIndex: idx,
        selectedOption: answers[idx] !== undefined ? answers[idx] : -1,
      }));
      const timeSpentSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);

      const res = await API.post(`/past-questions/public/${idOrSlug}/submit`, {
        answers: payloadAnswers,
        guestName,
        guestEmail,
        timeSpentSeconds,
      });
      setResult(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setAnswers({});
    setCurrent(0);
    setResult(null);
    startTimeRef.current = Date.now();
    if (exam?.durationMinutes > 0) setSecondsLeft(exam.durationMinutes * 60);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="max-w-[900px] mx-auto px-6 py-24 text-center text-gray-500">
          Loading exam...
        </div>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="max-w-[900px] mx-auto px-6 py-24 text-center">
          <h1 className="text-xl font-semibold text-gray-800 mb-2">Exam not found</h1>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <Link
            to="/past-questions"
            className="inline-flex items-center gap-2 bg-[#1687df] text-white px-5 py-2.5 rounded-full text-sm font-medium"
          >
            <FaArrowLeft /> Back to Past Questions
          </Link>
        </div>
      </div>
    );
  }

  const totalQ = exam.questions.length;

  return (
    <div className="min-h-screen bg-white text-[#333]">
      <Navbar />

      {/* Header bar */}
      <section className="border-b border-gray-100">
        <div className="max-w-[900px] mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate("/past-questions")}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#1687df]"
          >
            <FaArrowLeft className="text-xs" /> Back
          </button>
          <span className="text-[11px] text-gray-400 uppercase tracking-wide">
            {exam.category}
          </span>
        </div>
      </section>

      <div className="max-w-[900px] mx-auto px-6 py-8">
        {/* Title */}
        <div className="mb-6">
          <h1 className="text-[22px] md:text-[26px] font-semibold text-[#17364d]">
            {exam.title}
          </h1>
          {exam.description && (
            <p className="mt-1 text-[13px] text-gray-500">{exam.description}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] text-gray-500">
            <span>{totalQ} questions</span>
            {exam.durationMinutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <FaClock className="text-[#1687df]" /> {formatTime(secondsLeft)}
              </span>
            )}
            <span>Pass mark: {exam.passMark}%</span>
          </div>
        </div>

        {/* Guest name/email (shown only before submit) */}
        {!result && (
          <div className="grid sm:grid-cols-2 gap-3 mb-6">
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your name (optional — for your result record)"
              className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#1687df]"
            />
            <input
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="Email (optional)"
              className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#1687df]"
            />
          </div>
        )}

        {/* ============ QUESTION VIEW (before submit) ============ */}
        {!result && (
          <>
            <div className="mb-4 text-[12px] text-gray-500">
              Question {current + 1} of {totalQ} — {answeredCount} answered
            </div>

            <div className="bg-[#f8f9fa] rounded-xl p-5 md:p-6 border border-gray-100">
              <p className="text-[15px] md:text-[16px] font-medium text-[#17364d] leading-relaxed">
                {exam.questions[current].questionText}
              </p>
              <div className="mt-4 space-y-2">
                {exam.questions[current].options.map((opt, oIdx) => {
                  const selected = answers[current] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      onClick={() => selectOption(current, oIdx)}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-[14px] transition-all ${
                        selected
                          ? "border-[#1687df] bg-[#1687df]/5 text-[#17364d] font-medium"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <span className="inline-block w-6 text-gray-400 font-semibold">
                        {String.fromCharCode(65 + oIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation */}
            <div className="mt-5 flex items-center justify-between">
              <button
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0}
                className="px-4 py-2 rounded-lg text-sm border border-gray-200 disabled:opacity-40"
              >
                Previous
              </button>

              <div className="hidden md:flex gap-1">
                {exam.questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    className={`w-7 h-7 rounded-md text-[11px] font-semibold ${
                      i === current
                        ? "bg-[#1687df] text-white"
                        : answers[i] !== undefined
                        ? "bg-[#1687df]/15 text-[#1687df]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              {current < totalQ - 1 ? (
                <button
                  onClick={() => setCurrent((c) => Math.min(totalQ - 1, c + 1))}
                  className="px-4 py-2 rounded-lg text-sm bg-[#1687df] text-white font-medium"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg text-sm bg-[#f7c928] text-[#222] font-semibold disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Exam"}
                </button>
              )}
            </div>

            {/* Mobile submit button always available */}
            <div className="mt-5 flex justify-center md:hidden">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-5 py-2.5 rounded-lg text-sm bg-[#f7c928] text-[#222] font-semibold disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Exam"}
              </button>
            </div>
          </>
        )}

        {/* ============ RESULTS (after submit) ============ */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div
                className={`rounded-xl p-6 border ${
                  result.passed
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  {result.passed ? (
                    <FaCheckCircle className="text-green-500 text-3xl" />
                  ) : (
                    <FaTimesCircle className="text-red-500 text-3xl" />
                  )}
                  <div>
                    <h2 className="text-lg font-semibold text-[#17364d]">
                      {result.passed ? "You passed!" : "Keep practicing"}
                    </h2>
                    <p className="text-[12px] text-gray-500">
                      Pass mark: {result.passMark}%
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-4">
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase">Score</div>
                    <div className="text-2xl font-bold text-[#17364d]">
                      {result.score}/{result.totalPoints}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase">Percentage</div>
                    <div className="text-2xl font-bold text-[#1687df]">
                      {result.percentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase">Status</div>
                    <div
                      className={`text-lg font-bold ${
                        result.passed ? "text-green-600" : "text-red-500"
                      }`}
                    >
                      {result.passed ? "PASSED" : "FAILED"}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={restart}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm bg-[#1687df] text-white font-medium"
                  >
                    <FaRedo className="text-xs" /> Try Again
                  </button>
                  <button
                    onClick={() => navigate("/past-questions")}
                    className="px-4 py-2 rounded-lg text-sm border border-gray-200"
                  >
                    Back to list
                  </button>
                </div>
              </div>

              {/* Review */}
              {result.review && (
                <div>
                  <h3 className="text-[15px] font-semibold text-[#17364d] mb-3">
                    Answer Review
                  </h3>
                  <div className="space-y-4">
                    {result.review.map((r) => (
                      <div
                        key={r.questionIndex}
                        className="border border-gray-100 rounded-xl p-4 bg-white"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] ${
                              r.isCorrect ? "bg-green-500" : "bg-red-500"
                            }`}
                          >
                            {r.questionIndex + 1}
                          </span>
                          <div className="flex-1">
                            <p className="text-[14px] font-medium text-[#17364d]">
                              {r.questionText}
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {r.options.map((opt, oIdx) => {
                                const isCorrect = oIdx === r.correctAnswer;
                                const isSelected = oIdx === r.selectedOption;
                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-3 py-2 rounded-lg text-[13px] border ${
                                      isCorrect
                                        ? "border-green-300 bg-green-50 text-green-800"
                                        : isSelected
                                        ? "border-red-300 bg-red-50 text-red-700"
                                        : "border-gray-100 text-gray-600"
                                    }`}
                                  >
                                    <span className="font-semibold mr-2">
                                      {String.fromCharCode(65 + oIdx)}.
                                    </span>
                                    {opt}
                                    {isCorrect && (
                                      <span className="ml-2 text-[11px] font-semibold uppercase">
                                        ✓ Correct
                                      </span>
                                    )}
                                    {isSelected && !isCorrect && (
                                      <span className="ml-2 text-[11px] font-semibold uppercase">
                                        ✗ Your answer
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            {r.explanation && (
                              <p className="mt-3 text-[12px] text-gray-600 bg-gray-50 rounded-lg p-3 leading-relaxed">
                                <strong className="text-[#17364d]">Explanation:</strong>{" "}
                                {r.explanation}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!result.showAnswersAfterSubmit && (
                <p className="text-[12px] text-gray-500 text-center">
                  Answer review is disabled for this exam. Your score has been recorded.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Footer />
    </div>
  );
};

export default PastQuestionTake;