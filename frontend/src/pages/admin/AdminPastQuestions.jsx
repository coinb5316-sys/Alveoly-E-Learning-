// src/pages/admin/AdminPastQuestions.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  BarChart3,
  Search,
  BookOpen,
  CheckCircle2,
  Users,
  TrendingUp,
  Loader2,
  FileQuestion,
  Tags,
} from "lucide-react";
import API from "../../api/axios";

/* ============================================================
   PAGE
============================================================ */

const AdminPastQuestions = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const [listRes, statsRes, catRes] = await Promise.all([
        API.get("/past-questions/admin", { params: { search } }),
        API.get("/past-questions/admin/stats"),
        API.get("/past-questions/admin/categories"),
      ]);
      setExams(listRes.data.exams || []);
      setStats(statsRes.data);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const togglePublish = async (exam) => {
    try {
      setBusyId(exam._id);
      await API.put(`/past-questions/admin/${exam._id}`, {
        isPublished: !exam.isPublished,
      });
      await load();
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (exam) => {
    if (
      !window.confirm(
        `Delete "${exam.title}"? All attempts for this exam will also be removed.`
      )
    )
      return;
    try {
      setBusyId(exam._id);
      await API.delete(`/past-questions/admin/${exam._id}`);
      await load();
    } catch (err) {
      console.error(err);
      alert("Failed to delete exam");
    } finally {
      setBusyId(null);
    }
  };

  /* ---------- category filter (client-side) ---------- */
  const visibleExams =
    categoryFilter === "All"
      ? exams
      : exams.filter((e) => e.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* =====================================================
          PAGE HEADER
      ===================================================== */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            Past Questions
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Build free public exams. Anyone can take them — results are
            recorded here.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => navigate("/admin/past-questions/categories")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Tags className="h-4 w-4" />
            Categories
          </button>
          <button
            onClick={() => navigate("/admin/past-questions/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
          >
            <Plus className="h-4 w-4" />
            New Exam
          </button>
        </div>
      </div>

      {/* =====================================================
          STATS
      ===================================================== */}
      {stats && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={BookOpen}
            label="Total exams"
            value={stats.examCount}
            tone="blue"
          />
          <StatCard
            icon={CheckCircle2}
            label="Published"
            value={stats.publishedCount}
            tone="green"
          />
          <StatCard
            icon={Users}
            label="Total attempts"
            value={stats.attemptCount}
            tone="purple"
          />
          <StatCard
            icon={TrendingUp}
            label="Average score"
            value={`${stats.averagePercentage ?? 0}%`}
            tone="yellow"
          />
        </div>
      )}

      {/* =====================================================
          SEARCH + CATEGORY FILTER
      ===================================================== */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or category..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all"
            />
          </div>
        </div>

        {/* dynamic category filter chips — only show if we have categories */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              onClick={() => setCategoryFilter("All")}
              className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                categoryFilter === "All"
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c._id}
                onClick={() => setCategoryFilter(c.name)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                  categoryFilter === c.name
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {c.name}
                {c.isActive === false && (
                  <span className="text-[9px] opacity-60">(hidden)</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================
          TABLE
      ===================================================== */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading exams...
            </p>
          </div>
        ) : visibleExams.length === 0 ? (
          <EmptyState
            hasExams={exams.length > 0}
            onClearFilter={() => setCategoryFilter("All")}
            onCreate={() => navigate("/admin/past-questions/create")}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Exam</th>
                  <th className="text-left px-4 py-3 font-semibold">Category</th>
                  <th className="text-left px-4 py-3 font-semibold">Questions</th>
                  <th className="text-left px-4 py-3 font-semibold">Attempts</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {visibleExams.map((exam) => (
                  <tr
                    key={exam._id}
                    className="group hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center flex-shrink-0">
                          <FileQuestion className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
                            {exam.title}
                          </div>
                          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                            {exam.year ? `${exam.year} · ` : ""}
                            {exam.examType || "General"}
                            {exam.durationMinutes > 0
                              ? ` · ${exam.durationMinutes} min`
                              : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center text-[11px] font-medium px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        {exam.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                      {exam.questions?.length || 0}
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                      {exam.attemptsCount || 0}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill published={exam.isPublished} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1.5">
                        <IconBtn
                          title={exam.isPublished ? "Unpublish" : "Publish"}
                          onClick={() => togglePublish(exam)}
                          disabled={busyId === exam._id}
                        >
                          {exam.isPublished ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </IconBtn>
                        <IconBtn
                          title="View results"
                          onClick={() =>
                            navigate(
                              `/admin/past-questions/results?examId=${exam._id}`
                            )
                          }
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                        </IconBtn>
                        <IconBtn
                          title="Edit"
                          onClick={() =>
                            navigate(`/admin/past-questions/edit/${exam._id}`)
                          }
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </IconBtn>
                        <IconBtn
                          title="Delete"
                          danger
                          onClick={() => handleDelete(exam)}
                          disabled={busyId === exam._id}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
    </div>
  );
};

/* ============================================================
   SUB-COMPONENTS
============================================================ */

const StatCard = ({ icon: Icon, label, value, tone }) => {
  const toneMap = {
    blue: "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400",
    green: "bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400",
    purple:
      "bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400",
    yellow:
      "bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400",
  };
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 transition-all hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {value}
          </p>
        </div>
        <div className={`rounded-lg p-2.5 ${toneMap[tone] || toneMap.blue}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
};

const StatusPill = ({ published }) => (
  <span
    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md ${
      published
        ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        published ? "bg-green-500" : "bg-gray-400"
      }`}
    />
    {published ? "Published" : "Draft"}
  </span>
);

const IconBtn = ({ children, title, onClick, danger, disabled }) => (
  <button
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

const EmptyState = ({ hasExams, onCreate, onClearFilter }) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
      <FileQuestion className="h-7 w-7 text-gray-400 dark:text-gray-500" />
    </div>
    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
      {hasExams ? "No exams match this filter" : "No past-question exams yet"}
    </h3>
    <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
      {hasExams
        ? "Try a different category or clear the filter."
        : "Create your first public exam so visitors can start practising right away."}
    </p>
    <div className="mt-5 flex items-center gap-2">
      {hasExams ? (
        <button
          onClick={onClearFilter}
          className="px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          Clear filter
        </button>
      ) : (
        <button
          onClick={onCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
        >
          <Plus className="h-4 w-4" />
          Create your first exam
        </button>
      )}
    </div>
  </div>
);

export default AdminPastQuestions;