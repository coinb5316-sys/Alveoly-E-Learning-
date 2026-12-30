// src/pages/PastQuestions.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaSearch, FaBookOpen, FaClock, FaUsers, FaArrowRight, FaFilter } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import API from "../api/axios";

const CATEGORY_FALLBACK = ["All", "Nursing", "Medical", "Pharmacy", "Accounting", "Finance", "Legal"];

const PastQuestions = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState(CATEGORY_FALLBACK);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const res = await API.get("/past-questions/public", {
          params: { category, search, page, limit: 12 },
        });
        setExams(res.data.exams || []);
        setPages(res.data.pages || 1);

        // Build a dynamic category list from results
        const seen = new Set(CATEGORY_FALLBACK);
        (res.data.exams || []).forEach((e) => e.category && seen.add(e.category));
        setCategories(Array.from(seen));
      } catch (err) {
        console.error("Failed to load past questions:", err);
        setExams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, [category, search, page]);

  return (
    <div className="min-h-screen bg-white text-[#333]">
      <Navbar />

      {/* HERO */}
      <section className="bg-[#0c2234] text-white py-14 md:py-20">
        <div className="max-w-[1100px] mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-[26px] md:text-[36px] font-semibold leading-tight">
              Free Past Questions & <br className="hidden md:block" /> Mock Exams
            </h1>
            <p className="mt-3 text-white/70 text-[13px] md:text-[15px] max-w-[560px] leading-relaxed">
              Practice real exam-style questions across nursing, medical, pharmacy
              and more. Submit and see your score, correct answers and explanations
              instantly — no login required.
            </p>
          </motion.div>
        </div>
      </section>

      {/* FILTERS */}
      <section className="max-w-[1100px] mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by title or description..."
              className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 focus:border-[#1687df] outline-none text-sm"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <FaFilter className="text-gray-400 text-sm shrink-0" />
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => { setCategory(c); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                  category === c
                    ? "bg-[#1687df] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* LIST */}
      <section className="max-w-[1100px] mx-auto px-6 pb-16">
        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-44 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && exams.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-gray-500 text-sm">No past questions found for this filter.</p>
          </div>
        )}

        {!loading && exams.length > 0 && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {exams.map((exam, idx) => (
                <motion.button
                  key={exam._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => navigate(`/past-questions/${exam.slug || exam._id}`)}
                  className="text-left bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#1687df]/40 transition-all p-5 group"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#1687df]/10 text-[#1687df] px-2 py-0.5 rounded">
                      {exam.category}
                    </span>
                    {exam.year && (
                      <span className="text-[10px] text-gray-400">{exam.year}</span>
                    )}
                  </div>

                  <h3 className="text-[15px] font-semibold text-[#17364d] group-hover:text-[#1687df] transition-colors leading-snug">
                    {exam.title}
                  </h3>

                  {exam.description && (
                    <p className="mt-1.5 text-[12px] text-gray-500 line-clamp-2 leading-relaxed">
                      {exam.description}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-[11px] text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <FaBookOpen className="text-[#1687df]" />
                      {exam.questionCount} questions
                    </span>
                    {exam.durationMinutes > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <FaClock className="text-[#1687df]" />
                        {exam.durationMinutes} min
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <FaUsers className="text-[#1687df]" />
                      {exam.attemptsCount}
                    </span>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1.5 text-[#1687df] text-[12px] font-semibold group-hover:underline">
                    Start Exam <FaArrowRight className="text-[10px]" />
                  </span>
                </motion.button>
              ))}
            </div>

            {pages > 1 && (
              <div className="flex justify-center gap-2 mt-10">
                {[...Array(pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      page === i + 1
                        ? "bg-[#1687df] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <Footer />
    </div>
  );
};

export default PastQuestions;