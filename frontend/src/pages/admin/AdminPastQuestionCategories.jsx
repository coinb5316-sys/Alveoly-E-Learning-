// src/pages/admin/AdminPastQuestionCategories.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Loader2,
  Tags,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import API from "../../api/axios";

const AdminPastQuestionCategories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/past-questions/admin/categories");
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Failed to load categories"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing({ name: "", description: "", order: 0, isActive: true });
    setShowForm(true);
  };

  const openEdit = (cat) => {
    setEditing({ ...cat });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  const handleSave = async () => {
    if (!editing.name?.trim()) {
      alert("Category name is required");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: editing.name.trim(),
        description: (editing.description || "").trim(),
        order: Number(editing.order) || 0,
        isActive: editing.isActive !== false,
      };
      if (editing._id) {
        await API.put(`/past-questions/admin/categories/${editing._id}`, payload);
      } else {
        await API.post("/past-questions/admin/categories", payload);
      }
      closeForm();
      await load();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (
      !window.confirm(
        `Delete "${cat.name}"? This cannot be undone.${
          cat.examCount > 0
            ? `\n\nNote: ${cat.examCount} exam${
                cat.examCount > 1 ? "s" : ""
              } currently use this category.`
            : ""
        }`
      )
    )
      return;
    try {
      setBusyId(cat._id);
      await API.delete(`/past-questions/admin/categories/${cat._id}`);
      await load();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (cat) => {
    try {
      setBusyId(cat._id);
      await API.put(`/past-questions/admin/categories/${cat._id}`, {
        isActive: !cat.isActive,
      });
      await load();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Update failed");
    } finally {
      setBusyId(null);
    }
  };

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
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              Categories
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              These are the category chips shown on the public Past Questions
              page. Only categories you create here will appear to visitors.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
          >
            <Plus className="h-4 w-4" />
            New Category
          </button>
        </div>
      </div>

      {/* error */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* list */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading categories...
            </p>
          </div>
        ) : categories.length === 0 ? (
          <EmptyState onCreate={openCreate} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 font-semibold">
                    Description
                  </th>
                  <th className="text-left px-4 py-3 font-semibold">Exams</th>
                  <th className="text-left px-4 py-3 font-semibold">Order</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {categories.map((cat) => (
                  <tr
                    key={cat._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center flex-shrink-0">
                          <Tags className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {cat.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-600 dark:text-gray-400 max-w-[280px] truncate">
                      {cat.description || "—"}
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                      {cat.examCount ?? 0}
                    </td>
                    <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                      {cat.order ?? 0}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() => toggleActive(cat)}
                        disabled={busyId === cat._id}
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors disabled:opacity-40 ${
                          cat.isActive
                            ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-950/70"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                        }`}
                        title={cat.isActive ? "Click to deactivate" : "Click to activate"}
                      >
                        {cat.isActive ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {cat.isActive ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1.5">
                        <IconBtn
                          title="Edit"
                          onClick={() => openEdit(cat)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </IconBtn>
                        <IconBtn
                          title="Delete"
                          danger
                          disabled={busyId === cat._id}
                          onClick={() => handleDelete(cat)}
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

      {/* create / edit modal */}
      {showForm && editing && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeForm}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {editing._id ? "Edit Category" : "New Category"}
              </h2>
              <button
                onClick={closeForm}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  value={editing.name}
                  onChange={(e) =>
                    setEditing((c) => ({ ...c, name: e.target.value }))
                  }
                  placeholder="e.g. Nursing"
                  className={inputCls}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                  Description
                </label>
                <textarea
                  value={editing.description || ""}
                  onChange={(e) =>
                    setEditing((c) => ({
                      ...c,
                      description: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="Optional — helps admins identify this category"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                    Order
                  </label>
                  <input
                    type="number"
                    value={editing.order ?? 0}
                    onChange={(e) =>
                      setEditing((c) => ({
                        ...c,
                        order: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                    Status
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing((c) => ({
                        ...c,
                        isActive: c.isActive === false ? true : false,
                      }))
                    }
                    className={`w-full h-[42px] rounded-lg text-sm font-medium transition-colors ${
                      editing.isActive !== false
                        ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {editing.isActive !== false ? "Active" : "Hidden"}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Hidden categories don't appear in the public filter chips, but
                exams that use them stay intact.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-800">
              <button
                onClick={closeForm}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl disabled:opacity-50 transition-all"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {editing._id ? "Update" : "Create"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- small shared pieces ---------- */

const inputCls =
  "w-full px-3 py-2.5 rounded-lg text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all";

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

const EmptyState = ({ onCreate }) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
      <Tags className="h-7 w-7 text-gray-400 dark:text-gray-500" />
    </div>
    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
      No categories yet
    </h3>
    <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
      Create your first category so visitors can filter the public exams.
    </p>
    <button
      onClick={onCreate}
      className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
    >
      <Plus className="h-4 w-4" />
      Create your first category
    </button>
  </div>
);

export default AdminPastQuestionCategories;