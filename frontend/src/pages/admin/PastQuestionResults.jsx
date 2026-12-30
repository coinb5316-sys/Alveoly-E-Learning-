// src/pages/admin/PastQuestionResults.jsx
import React, { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";
import pastQuestionApi from "../../api/pastQuestionApi";

export default function PastQuestionResults() {
  const { id } = useParams();
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await pastQuestionApi.adminResults(id, {
        page: pagination.page,
        limit: 20,
        search: search || undefined,
      });
      setAttempts(res.data.data || []);
      setStats(res.data.stats || null);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch {
      toast.error("Failed to load results");
    } finally {
      setLoading(false);
    }
  }, [id, search, pagination.page]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (attemptId) => {
    try {
      const res = await pastQuestionApi.adminAttemptDetail(attemptId);
      setDetail(res.data.data);
    } catch {
      toast.error("Failed to load attempt");
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link to="/admin/past-questions" className="text-sm text-purple-600 hover:underline">
          ← Back to Past Questions
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Results</h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <StatCard label="Attempts" value={stats.totalAttempts} />
          <StatCard label="Avg Score" value={`${stats.avgScore}%`} />
          <StatCard label="Pass Rate" value={`${stats.passRate}%`} />
          <StatCard label="Highest" value={`${stats.maxScore}%`} />
          <StatCard label="Lowest" value={`${stats.minScore}%`} />
        </div>
      )}

      <div className="mb-6">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
          placeholder="Search by name or email..."
          className="w-full md:w-96 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500">Loading...</div>
        ) : attempts.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No attempts yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Student</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Email</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Score</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Result</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Time</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Submitted</th>
                  <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attempts.map((a) => (
                  <tr key={a._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {a.guestName || "Anonymous"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{a.guestEmail || "—"}</td>
                    <td className="px-4 py-3 text-center font-bold">
                      {a.correctCount}/{a.totalQuestions} ({a.scorePercent}%)
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          a.passed
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {a.passed ? "Passed" : "Failed"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">
                      {formatDuration(a.timeSpentSeconds)}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(a.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openDetail(a._id)}
                        className="text-purple-600 hover:underline"
                      >
                        View Answers
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            disabled={pagination.page <= 1}
            onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            disabled={pagination.page >= pagination.pages}
            onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Detail modal */}
      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                {detail.guestName || "Anonymous"} — {detail.scorePercent}%
              </h2>
              <button
                onClick={() => setDetail(null)}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {detail.answers.map((a, idx) => (
                <div
                  key={a.questionId || idx}
                  className={`border rounded-xl p-4 ${
                    a.isCorrect ? "border-green-200" : "border-red-200"
                  }`}
                >
                  <p className="font-medium text-sm text-gray-900 mb-2">
                    {idx + 1}. {a.questionText}
                  </p>
                  <div className="text-xs space-y-1">
                    {a.options.map((o) => (
                      <div
                        key={o.label}
                        className={`px-2 py-1 rounded ${
                          o.label === a.correctOption
                            ? "bg-green-50 text-green-800 font-semibold"
                            : o.label === a.selectedOption
                            ? "bg-red-50 text-red-800"
                            : "text-gray-600"
                        }`}
                      >
                        {o.label}. {o.text}
                        {o.label === a.correctOption && " ✓"}
                        {o.label === a.selectedOption && !a.isCorrect && " ✗"}
                      </div>
                    ))}
                  </div>
                  {a.explanation && (
                    <p className="text-xs text-gray-600 mt-2 italic">
                      Explanation: {a.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function formatDuration(sec) {
  if (!sec) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}