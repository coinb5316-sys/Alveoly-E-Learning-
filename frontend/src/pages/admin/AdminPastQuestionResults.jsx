// src/pages/admin/AdminPastQuestionResults.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaEye } from "react-icons/fa";
import API from "../../api/axios";

const AdminPastQuestionResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const examId = searchParams.get("examId") || "";

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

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
      const res = await API.get(`/past-questions/admin/results/${attemptId}`);
      setSelectedAttempt(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to load attempt detail");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="p-6">
      <button
        onClick={() => navigate("/admin/past-questions")}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#1687df] mb-4"
      >
        <FaArrowLeft className="text-xs" /> Back to Past Questions
      </button>

      <h1 className="text-2xl font-semibold text-[#17364d] mb-1">
        Past-Question Results
      </h1>
      <p className="text-[13px] text-gray-500 mb-6">
        {examId ? "Showing attempts for the selected exam." : "All attempts across every exam."}
      </p>

      {loading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-xl text-gray-500 text-sm">
          No attempts yet.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-gray-100">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
              <tr>
                <th className="text-left px-4 py-3">Participant</th>
                <th className="text-left px-4 py-3">Exam</th>
                <th className="text-left px-4 py-3">Score</th>
                <th className="text-left px-4 py-3">%</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Submitted</th>
                <th className="text-right px-4 py-3">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {results.map((r) => (
                <tr key={r._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#17364d]">
                      {r.user?.name || r.guestName || "Guest"}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {r.user?.email || r.guestEmail || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.exam?.title || "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.score}/{r.totalPoints}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#17364d]">
                    {r.percentage}%
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] font-semibold px-2 py-1 rounded ${
                        r.passed
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {r.passed ? "PASSED" : "FAILED"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-[12px]">
                    {new Date(r.submittedAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openDetail(r._id)}
                      className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-[#1687df]/10 hover:text-[#1687df] inline-flex items-center justify-center text-xs"
                      title="View detail"
                    >
                      <FaEye />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail modal */}
      {selectedAttempt && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center overflow-y-auto p-4"
          onClick={() => setSelectedAttempt(null)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full p-6 my-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#17364d]">
                {selectedAttempt.attempt.guestName ||
                  selectedAttempt.attempt.user?.name ||
                  "Guest"}{" "}
                — {selectedAttempt.attempt.percentage}%
              </h2>
              <button
                onClick={() => setSelectedAttempt(null)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="text-center py-6 text-gray-400">Loading...</div>
            ) : (
              <div className="space-y-4">
                {(selectedAttempt.review || []).map((r) => (
                  <div key={r.questionIndex} className="border border-gray-100 rounded-lg p-4">
                    <p className="text-[14px] font-medium text-[#17364d]">
                      {r.questionIndex + 1}. {r.questionText}
                    </p>
                    <div className="mt-2 space-y-1">
                      {r.options.map((opt, oIdx) => {
                        const isCorrect = oIdx === r.correctAnswer;
                        const isSelected = oIdx === r.selectedOption;
                        return (
                          <div
                            key={oIdx}
                            className={`px-3 py-1.5 rounded text-[13px] border ${
                              isCorrect
                                ? "border-green-300 bg-green-50 text-green-800"
                                : isSelected
                                ? "border-red-300 bg-red-50 text-red-700"
                                : "border-gray-100 text-gray-600"
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                            {isCorrect && " ✓"}
                            {isSelected && !isCorrect && " (selected)"}
                          </div>
                        );
                      })}
                    </div>
                    {r.explanation && (
                      <p className="mt-2 text-[12px] text-gray-600 bg-gray-50 rounded p-2">
                        <strong>Explanation:</strong> {r.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPastQuestionResults;