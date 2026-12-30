// src/api/pastQuestionApi.js
import API from "./axios";

export const pastQuestionApi = {
  /* ---------- Public ---------- */
  list: (params = {}) => API.get("/past-questions", { params }),
  getOne: (id) => API.get(`/past-questions/${id}`),
  submit: (id, payload) => API.post(`/past-questions/${id}/submit`, payload),
  getAttempt: (attemptId) => API.get(`/past-questions/attempts/${attemptId}`),

  /* ---------- Admin ---------- */
  adminList: (params = {}) => API.get("/admin/past-questions", { params }),
  adminGetOne: (id) => API.get(`/admin/past-questions/${id}`),
  adminCreate: (payload) => API.post("/admin/past-questions", payload),
  adminUpdate: (id, payload) => API.put(`/admin/past-questions/${id}`, payload),
  adminDelete: (id) => API.delete(`/admin/past-questions/${id}`),

  adminAddQuestion: (id, payload) =>
    API.post(`/admin/past-questions/${id}/questions`, payload),
  adminUpdateQuestion: (id, qid, payload) =>
    API.put(`/admin/past-questions/${id}/questions/${qid}`, payload),
  adminDeleteQuestion: (id, qid) =>
    API.delete(`/admin/past-questions/${id}/questions/${qid}`),
  adminBulkAddQuestions: (id, questions) =>
    API.post(`/admin/past-questions/${id}/questions/bulk`, { questions }),

  adminResults: (id, params = {}) =>
    API.get(`/admin/past-questions/${id}/results`, { params }),
  adminAttemptDetail: (attemptId) =>
    API.get(`/admin/past-questions/attempts/${attemptId}`),
  adminOverviewStats: () => API.get("/admin/past-questions/stats/overview"),
};

export default pastQuestionApi;