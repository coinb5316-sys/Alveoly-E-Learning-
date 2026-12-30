// src/pages/admin/AdminPastQuestions.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaEdit, FaTrash, FaEye, FaEyeSlash, FaChartBar } from "react-icons/fa";
import API from "../../api/axios";

const AdminPastQuestions = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [listRes, statsRes] = await Promise.all([
        API.get("/past-questions/admin", { params: { search } }),
        API.get("/past-questions/admin/stats"),
      ]);
      setExams(listRes.data.exams || []);
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [search]);

  const togglePublish = async (exam) => {
    try {
      await API.put(`/past-questions/admin/${exam._id}`, {
        isPublished: !exam.isPublished,
      });
      load();
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  const handleDelete = async (exam) => {
    if (!window.confirm(`Delete "${exam.title}"? All attempts will also be removed.`)) return;
    try {
      await API.delete(`/past-questions/admin/${exam._id}`);
      load();
    } catch (err) {
      console.error(err);
      alert("Failed to delete exam");
    }
  };

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#17364d]">Past Questions</h1>
          <p className="text-[13px] text-gray-500 mt-1">
            Create public practice exams. Anyone can take them — results are recorded here.
          </p>
        </div>
        <button
          onClick={() => navigate("/admin/past-questions/create")}
          className="inline-flex items-center gap-2 bg-[#1687df] text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#0d76c8]"
        >
          <FaPlus className="text-xs" /> New Exam
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="Total exams" value={stats.examCount} />
          <StatCard label="Published" value={stats.publishedCount} />
          <StatCard label="Total attempts" value={stats.attemptCount} />
          <StatCard label="Average score" value={`${stats.averagePercentage}%`} />
        </div>
      )}

      {/* Search */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search exams..."
        className="w-full sm:w-80 px-3 py-2 border border-gray-200 rounded-lg text-sm mb-4 outline-none focus:border-[#1687df]"
      />

      {/* Table */}
      {loading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-xl text-gray-500 text-sm">
          No past-question exams yet. Click "New Exam" to create one.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-gray-100">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
              <tr>
                <th className="text-left px-4 py-3">Title</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-left px-4 py-3">Questions</th>
                <th className="text-left px-4 py-3">Attempts</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {exams.map((exam) => (
                <tr key={exam._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#17364d]">{exam.title}</div>
                    <div className="text-[11px] text-gray-400">
                      {exam.year ? `${exam.year} · ` : ""}
                      {exam.examType}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{exam.category}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {exam.questions?.length || 0}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{exam.attemptsCount || 0}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] font-semibold px-2 py-1 rounded ${
                        exam.isPublished
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {exam.isPublished ? "PUBLISHED" : "DRAFT"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <IconBtn
                        title={exam.isPublished ? "Unpublish" : "Publish"}
                        onClick={() => togglePublish(exam)}
                      >
                        {exam.isPublished ? <FaEyeSlash /> : <FaEye />}
                      </IconBtn>
                      <IconBtn
                        title="Results"
                        onClick={() =>
                          navigate(`/admin/past-questions/results?examId=${exam._id}`)
                        }
                      >
                        <FaChartBar />
                      </IconBtn>
                      <IconBtn
                        title="Edit"
                        onClick={() =>
                          navigate(`/admin/past-questions/edit/${exam._id}`)
                        }
                      >
                        <FaEdit />
                      </IconBtn>
                      <IconBtn title="Delete" danger onClick={() => handleDelete(exam)}>
                        <FaTrash />
                      </IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value }) => (
  <div className="bg-white rounded-xl border border-gray-100 p-4">
    <div className="text-[11px] text-gray-500 uppercase">{label}</div>
    <div className="text-xl font-bold text-[#17364d] mt-1">{value}</div>
  </div>
);

const IconBtn = ({ children, title, onClick, danger }) => (
  <button
    title={title}
    onClick={onClick}
    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs transition-colors ${
      danger
        ? "bg-red-50 text-red-500 hover:bg-red-100"
        : "bg-gray-100 text-gray-600 hover:bg-[#1687df]/10 hover:text-[#1687df]"
    }`}
  >
    {children}
  </button>
);

export default AdminPastQuestions;