// src/pages/admin/PastQuestionsAdmin.jsx
import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import pastQuestionApi from "../../api/pastQuestionApi";

export default function PastQuestionsAdmin() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await pastQuestionApi.adminList({
        search: search || undefined,
        page: pagination.page,
        limit: 20,
      });
      setItems(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error("Failed to load");
    } finally {
      setLoading(false);
    }
  }, [search, pagination.page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    pastQuestionApi.adminOverviewStats()
      .then((res) => setStats(res.data.data))
      .catch(() => {});
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" and all its questions & results?`)) return;
    try {
      await pastQuestionApi.adminDelete(id);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  const togglePublish = async (item) => {
    try {
      await pastQuestionApi.adminUpdate(item._id, { isPublished: !item.isPublished });
      toast.success(item.isPublished ? "Unpublished" : "Published");
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Past Questions & Exams</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create and manage public practice exams. Results appear live for students.
          </p>
        </div>
        <Link
          to="/admin/past-questions/create"
          className="bg-purple-600 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-purple-700"
        >
          + New Past Question
        </Link>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard label="Total Sets" value={stats.totalPQ} />
          <StatCard label="Published" value={stats.publishedPQ} />
          <StatCard label="Questions" value={stats.totalQuestions} />
          <StatCard label="Attempts" value={stats.totalAttempts} />
        </div>
      )}

      {/* Search */}
      <div className="mb-6">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
          placeholder="Search by title or subject..."
          className="w-full md:w-96 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No past questions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Title</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Category</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Subject</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Qs</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Attempts</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.title}</td>
                    <td className="px-4 py-3 text-gray-600">{item.category}</td>
                    <td className="px-4 py-3 text-gray-600">{item.subject}</td>
                    <td className="px-4 py-3 text-center">{item.questionCount}</td>
                    <td className="px-4 py-3 text-center">{item.attemptCount}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => togglePublish(item)}
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          item.isPublished
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.isPublished ? "Published" : "Draft"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link
                        to={`/admin/past-questions/${item._id}/edit`}
                        className="text-purple-600 hover:underline"
                      >
                        Edit
                      </Link>
                      <Link
                        to={`/admin/past-questions/${item._id}/results`}
                        className="text-blue-600 hover:underline"
                      >
                        Results
                      </Link>
                      <button
                        onClick={() => handleDelete(item._id, item.title)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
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