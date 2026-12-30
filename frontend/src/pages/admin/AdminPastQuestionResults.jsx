// src/pages/admin/AdminPastQuestionResults.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  Users,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Loader2,
  Search,
  X,
  Clock,
} from "lucide-react";
import API from "../../api/axios";

/* ============================================================
   PAGE
============================================================ */

const AdminPastQuestionResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const examId = searchParams.get("examId") || "";

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | passed | failed

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await API.get("/past-questions/admin/results", {
          params: examId ? { examId } : {},
        });
        setResults(res.data.results || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [examId]);

  const openDetail = async (attemptId) => {
    try {
      setDetailLoading(true);
      const res = await API.get(
        `/past-questions/admin/results/${attemptId}`
      );
      setSelectedAttempt(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to load attempt detail");
    } finally {
      setDetailLoading(false);
    }
  };

  /* ---------- derived: stats + filtered list ---------- */
  const summary = useMemo(() => {
    if (!results.length)
      return { total: 0, passRate: 0, average: 0, passed: 0, failed: 0 };
    const passed = results.filter((r) => r.passed).length;
    const failed = results.length - passed;
    const average =
      results.reduce((sum, r) => sum + (Number(r.percentage) || 0), 0) /
      results.length;
    return {
      total: results.length,
      passed,
      failed,
      passRate: Math.round((passed / results.length) * 100),
      average: Math.round(average * 10) / 10,
    };
  }, [results]);

  const filtered = useMemo(() => {
    return results.filter((r) => {
      if (filter === "passed" && !r.passed) return false;
      if (filter === "failed" && r.passed) return false;
      if (search) {
        const hay = `${r.user?.name || r.guestName || ""} ${
          r.user?.email || r.guestEmail || ""
        } ${r.exam?.title || ""}`.toLowerCase();
        return hay.includes(search.toLowerCase());
      }
      return true;
    });
  }, [results, filter, search]);

  return (
    <div className="space-y-6">
      {/* header */}
      <div>
        <button
          onClick={() => navigate("/admin/past-questions")}
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Past Questions
        </button>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
          Past-Question Results
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          {examId
            ? "Showing attempts for the selected exam."
            : "Every attempt across all exams, most recent first."}
        </p>
      </div>

      {/* summary strip */}
      {!loading && results.length > 0 && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            icon={Users}
            label="Total attempts"
            value={summary.total}
            tone="blue"
          />
          <SummaryCard
            icon={CheckCircle2}
            label="Passed"
            value={summary.passed}
            tone="green"
          />
          <SummaryCard
            icon={XCircle}
            label="Failed"
            value={summary.failed}
            tone="red"
          />
          <SummaryCard
            icon={TrendingUp}
            label="Average score"
            value={`${summary.average}%`}
            tone="purple"
            hint={`Pass rate: ${summary.passRate}%`}
          />
        </div>
      )}

      {/* filter bar */}
      {!loading && results.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by participant or exam..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all"
            />
          </div>
          <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1 self-start">
            {["all", "passed", "failed"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                  filter === f
                    ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* table */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading results...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState hasResults={results.length > 0} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">
                    Participant
                  </th>
                  <th className="text-left px-4 py-3 font-semibold">Exam</th>
                  <th className="text-left px-4 py-3 font-semibold">Score</th>
                  <th className="text-left px-4 py-3 font-semibold">%</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">
                    Submitted
                  </th>
                  <th className="text-right px-4 py-3 font-semibold">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((r) => (
                  <tr
                    key={r._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold flex items-center justify-center flex-shrink-0">
                          {(r.user?.name || r.guestName || "G")
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
                            {r.user?.name || r.guestName || "Guest"}
                          </div>
                          <div className="text-[11px] text-gray-400 dark:text-gray-500 truncate">
                            {r.user?.email || r.guestEmail || "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300 max-w-[220px] truncate">
                      {r.exam?.title || "—"}
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                      {r.score}/{r.totalPoints}
                    </td>
                    <td className="px-4 py-4 font-semibold text-gray-900 dark:text-gray-100">
                      {r.percentage}%
                    </td>
                    <td className="px-4 py-4">
                      <ResultPill passed={r.passed} />
                    </td>
                    <td className="px-4 py-4 text-gray-500 dark:text-gray-400 text-[12px] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        {new Date(r.submittedAt).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => openDetail(r._id)}
                        className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center justify-center transition-colors"
                        title="View detail"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* detail modal */}
      {selectedAttempt && (
        <AttemptModal
          data={selectedAttempt}
          loading={detailLoading}
          onClose={() => setSelectedAttempt(null)}
        />
      )}
    </div>
  );
};

/* ============================================================
   SUB-COMPONENTS
============================================================ */

const SummaryCard = ({ icon: Icon, label, value, tone, hint }) => {
  const toneMap = {
    blue: "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400",
    green: "bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400",
    red: "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400",
    purple:
      "bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400",
  };
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {value}
          </p>
          {hint && (
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              {hint}
            </p>
          )}
        </div>
        <div className={`rounded-lg p-2.5 ${toneMap[tone] || toneMap.blue}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
};

const ResultPill = ({ passed }) => (
  <span
    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md ${
      passed
        ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
        : "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        passed ? "bg-green-500" : "bg-red-500"
      }`}
    />
    {passed ? "Passed" : "Failed"}
  </span>
);

const EmptyState = ({ hasResults }) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
      <Users className="h-7 w-7 text-gray-400 dark:text-gray-500" />
    </div>
    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
      {hasResults ? "No matches" : "No attempts yet"}
    </h3>
    <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
      {hasResults
        ? "Try adjusting your search or filter."
        : "Once a visitor takes an exam, their attempt will show up here."}
    </p>
  </div>
);

const AttemptModal = ({ data, loading, onClose }) => {
  const attempt = data.attempt;
  const review = data.review || [];
  const pct = Math.round(attempt.percentage);
  const passed = attempt.passed;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl max-w-3xl w-full my-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-t-2xl">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
              {attempt.guestName || attempt.user?.name || "Guest"}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
              {attempt.exam?.title || "Exam"} ·{" "}
              {new Date(attempt.submittedAt).toLocaleString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 ml-3"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* body */}
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-7 w-7 text-blue-500 animate-spin mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Loading attempt...
              </p>
            </div>
          ) : (
            <>
              {/* score summary */}
              <div
                className={`flex flex-col sm:flex-row sm:items-center gap-5 p-5 rounded-xl border mb-6 ${
                  passed
                    ? "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900/50"
                    : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50"
                }`}
              >
                <div className="relative flex-shrink-0 mx-auto sm:mx-0">
                  <svg width="104" height="104" className="-rotate-90">
                    <circle
                      cx="52"
                      cy="52"
                      r={radius}
                      stroke={
                        passed
                          ? "rgba(16,185,129,0.2)"
                          : "rgba(239,68,68,0.2)"
                      }
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="52"
                      cy="52"
                      r={radius}
                      stroke={passed ? "#10b981" : "#ef4444"}
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-gray-900 dark:text-gray-100 leading-none">
                      {pct}%
                    </span>
                    <span className="text-[9px] text-gray-500 dark:text-gray-400 uppercase tracking-wider mt-1">
                      Score
                    </span>
                  </div>
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide mb-2 ${
                      passed
                        ? "bg-green-100 text-green-700 dark:bg-green-950/70 dark:text-green-400"
                        : "bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-400"
                    }`}
                  >
                    {passed ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {passed ? "Passed" : "Failed"}
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {attempt.score}/{attempt.totalPoints}
                    </span>{" "}
                    points · Pass mark {attempt.exam?.passMark ?? 50}%
                  </p>
                </div>
              </div>

              {/* review */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  Answer review
                </h3>
                <div className="space-y-3">
                  {review.map((r) => (
                    <div
                      key={r.questionIndex}
                      className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${
                            r.isCorrect ? "bg-green-500" : "bg-red-500"
                          }`}
                        >
                          {r.questionIndex + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium text-gray-900 dark:text-gray-100">
                            {r.questionText}
                          </p>
                          <div className="mt-2 space-y-1">
                            {r.options.map((opt, oIdx) => {
                              const isCorrect = oIdx === r.correctAnswer;
                              const isSelected = oIdx === r.selectedOption;
                              return (
                                <div
                                  key={oIdx}
                                  className={`px-3 py-1.5 rounded-md text-[12px] border flex items-start gap-2 ${
                                    isCorrect
                                      ? "border-green-300 dark:border-green-800 bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-300"
                                      : isSelected
                                      ? "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                                      : "border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400"
                                  }`}
                                >
                                  <span className="font-semibold flex-shrink-0">
                                    {String.fromCharCode(65 + oIdx)}.
                                  </span>
                                  <span className="flex-1">{opt}</span>
                                  {isCorrect && (
                                    <span className="text-[9px] font-bold uppercase flex-shrink-0">
                                      Correct
                                    </span>
                                  )}
                                  {isSelected && !isCorrect && (
                                    <span className="text-[9px] font-bold uppercase flex-shrink-0">
                                      Selected
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {r.explanation && (
                            <div className="mt-2.5 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2.5">
                              <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                                Explanation
                              </p>
                              <p className="text-[12px] text-gray-700 dark:text-gray-300 leading-relaxed">
                                {r.explanation}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPastQuestionResults;