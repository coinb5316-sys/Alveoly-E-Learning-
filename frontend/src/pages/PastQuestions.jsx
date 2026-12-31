// src/pages/PastQuestions.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaSearch,
  FaBookOpen,
  FaClock,
  FaUsers,
  FaArrowRight,
  FaFilter,
  FaStar,
  FaCheckCircle,
  FaLightbulb,
  FaGraduationCap,
  FaChartLine,
  FaTimes,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AdSlot from "../components/AdSlot";
import API from "../api/axios";

/* ============================================================
   PAGE
============================================================ */

const PastQuestions = () => {
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState([]); // admin-managed names
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  /* ---------- load categories once ---------- */
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setCategoriesLoading(true);
        const res = await API.get("/past-questions/public/categories");
        const names = (res.data.categories || []).map((c) => c.name);
        setCategories(names);
      } catch (err) {
        console.error("Failed to load categories:", err);
        setCategories([]);
      } finally {
        setCategoriesLoading(false);
      }
    };
    loadCategories();
  }, []);

  /* ---------- load exams on filter change ---------- */
  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const res = await API.get("/past-questions/public", {
          params: { category, search, page, limit: 12 },
        });
        setExams(res.data.exams || []);
        setPages(res.data.pages || 1);
        setTotal(res.data.total || 0);
      } catch (err) {
        console.error("Failed to load past questions:", err);
        setExams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, [category, search, page]);

  /* ---------- category list for chips: "All" + admin names ---------- */
  const categoryChips = ["All", ...categories];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1f2937]">
      <Navbar />

      {/* SPACER — pushes content below the fixed navbar */}
      <div className="h-[64px] md:h-[72px]" />

      {/* =====================================================
          HERO
      ===================================================== */}
      <section className="relative overflow-hidden bg-[#0c2234] text-white">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#1687df]/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#f7c928]/10 blur-3xl" />

        <div className="relative max-w-[1150px] mx-auto px-6 pt-14 pb-16 md:pt-16 md:pb-20">
          <div className="grid md:grid-cols-[1.05fr_0.95fr] gap-10 md:gap-12 items-center">
            {/* Left copy */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="inline-flex items-center gap-2 text-[10px] md:text-[11px] font-semibold uppercase tracking-wider text-[#f7c928] bg-white/10 px-3 py-1.5 rounded-full mb-4">
                <FaStar className="text-[9px]" />
                100% Free · No login required
              </span>

              <h1 className="text-[28px] sm:text-[36px] md:text-[44px] font-semibold leading-[1.08]">
                Practice past questions
                <br />
                the way they're really asked.
              </h1>

              <p className="mt-4 text-white/75 text-[13px] md:text-[15px] max-w-[480px] leading-relaxed">
                Real exam-style questions across nursing, medical, pharmacy and
                more. Submit and see your score, correct answers and
                step-by-step explanations instantly — right in your browser.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] text-white/70">
                <span className="inline-flex items-center gap-2">
                  <FaBookOpen className="text-[#f7c928] text-[13px]" />
                  {total > 0 ? `${total} exams` : "New exams weekly"}
                </span>
                <span className="inline-flex items-center gap-2">
                  <FaCheckCircle className="text-[#f7c928] text-[13px]" />
                  Instant scoring
                </span>
                <span className="inline-flex items-center gap-2">
                  <FaLightbulb className="text-[#f7c928] text-[13px]" />
                  Explanations included
                </span>
              </div>
            </motion.div>

            {/* Right: quiz banner image */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10">
                <img
                  src="https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=1200&q=80"
                  alt="Students preparing for exams"
                  className="w-full h-[220px] md:h-[300px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#0c2234]/70 via-transparent to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 md:bottom-5 md:left-5 md:right-5 bg-white/95 backdrop-blur-md rounded-xl p-3.5 shadow-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#1687df]/10 flex items-center justify-center flex-shrink-0">
                      <FaChartLine className="text-[#1687df] text-sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-gray-500 uppercase tracking-wide leading-none">
                        Live now
                      </p>
                      <p className="text-[13px] font-semibold text-[#0c2234] truncate mt-1">
                        NCLEX-style practice, free for everyone
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================
          FILTER BAR
      ===================================================== */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-[1150px] mx-auto px-6 py-5">
          <div className="flex flex-col md:flex-row gap-4 md:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by title or description…"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-gray-200 focus:border-[#1687df] focus:ring-2 focus:ring-[#1687df]/10 outline-none text-[13px] transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Clear search"
                >
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>

            {/* Category chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
              <FaFilter className="text-gray-400 text-xs shrink-0 ml-1" />
              {categoriesLoading ? (
                <>
                  {[...Array(4)].map((_, i) => (
                    <span
                      key={i}
                      className="h-[26px] w-16 rounded-full bg-gray-100 animate-pulse inline-block"
                    />
                  ))}
                </>
              ) : (
                categoryChips.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setCategory(c);
                      setPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-all ${
                      category === c
                        ? "bg-[#1687df] text-white shadow-sm shadow-[#1687df]/30"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {c}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          AD SLOT A — leaderboard, above the exam grid
          Rule: one leaderboard above the fold, once.
      ===================================================== */}
      <section className="max-w-[1150px] mx-auto px-6 pt-6">
        <AdSlot
          type="adsense"
          slot={import.meta.env.VITE_AD_SLOT_TOP}
          size="leaderboard"
          label="Ad"
          className="min-h-[90px]"
        />
      </section>

      {/* =====================================================
          LISTING
      ===================================================== */}
      <section className="max-w-[1150px] mx-auto px-6 py-10">
        {/* loading */}
        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-56 rounded-2xl bg-white border border-gray-100 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* empty */}
        {!loading && exams.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <FaBookOpen className="text-gray-400 text-xl" />
            </div>
            <h3 className="text-[15px] font-semibold text-[#0c2234] mb-1">
              No exams found
            </h3>
            <p className="text-gray-500 text-[13px]">
              Try a different category or clear your search.
            </p>
          </div>
        )}

        {/* cards */}
        {!loading && exams.length > 0 && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {/*
                flatMap lets each card optionally return a second element
                (the inline ad) without breaking the grid flow.
                We inject the ad after the 6th card ONLY when there are
                more than 6 exams, so it never feels awkward on small pages.
              */}
              {exams.flatMap((exam, idx) => {
                const card = (
                  <ExamCard
                    key={exam._id}
                    exam={exam}
                    delay={idx * 0.04}
                    onStart={() =>
                      navigate(`/past-questions/${exam.slug || exam._id}`)
                    }
                  />
                );

                // AD SLOT B — inline ad after the 6th card
                if (idx === 5 && exams.length > 6) {
                  return [
                    card,
                    <AdSlot
                      key={`ad-${exam._id}`}
                      type="adsense"
                      slot={import.meta.env.VITE_AD_SLOT_INLINE}
                      size="inline"
                      label="Ad"
                      className="min-h-[100px]"
                    />,
                  ];
                }

                return [card];
              })}
            </div>

            {/* pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-2 rounded-lg text-[12px] bg-white border border-gray-200 text-gray-600 disabled:opacity-40 hover:border-[#1687df] hover:text-[#1687df] transition-colors"
                >
                  Prev
                </button>
                {[...Array(pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-9 h-9 rounded-lg text-[12px] font-semibold transition-all ${
                      page === i + 1
                        ? "bg-[#1687df] text-white shadow-sm shadow-[#1687df]/30"
                        : "bg-white border border-gray-200 text-gray-600 hover:border-[#1687df] hover:text-[#1687df]"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page === pages}
                  className="px-3 py-2 rounded-lg text-[12px] bg-white border border-gray-200 text-gray-600 disabled:opacity-40 hover:border-[#1687df] hover:text-[#1687df] transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* =====================================================
          HOW IT WORKS
      ===================================================== */}
      <section className="bg-white border-t border-gray-100">
        <div className="max-w-[1150px] mx-auto px-6 py-14">
          <div className="text-center mb-10">
            <h2 className="text-[20px] md:text-[24px] font-semibold text-[#0c2234]">
              How it works
            </h2>
            <p className="text-[13px] text-gray-500 mt-2">
              Three steps. No account. No cost.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            <HowStep
              n="1"
              icon={FaGraduationCap}
              title="Pick a set"
              text="Choose the exam that matches your course or target test."
            />
            <HowStep
              n="2"
              icon={FaCheckCircle}
              title="Answer at your pace"
              text="Select answers, use the navigator, and submit when ready."
            />
            <HowStep
              n="3"
              icon={FaChartLine}
              title="See your score"
              text="Instant grading, correct answers, and clear explanations."
            />
          </div>
        </div>
      </section>

      {/* =====================================================
          AD SLOT C — house ad promoting your own plans.
          This is the highest-converting slot because it's YOUR product.
      ===================================================== */}
      <section className="max-w-[1150px] mx-auto px-6 pb-14">
        <AdSlot
          type="house"
          title="Want unlimited access to premium exams & AI tutoring?"
          text="Upgrade to Alveoly Premium and unlock 500+ past questions, AI explanations, and live classes."
          linkUrl="/pricing"
          size="inline"
          label="Alveoly"
          className="min-h-[80px]"
        />
      </section>

      <Footer />
    </div>
  );
};

/* ============================================================
   EXAM CARD
============================================================ */

const ExamCard = ({ exam, delay, onStart }) => {
  const [hover, setHover] = useState(false);

  const tone =
    exam.attemptsCount > 40
      ? "hot"
      : exam.attemptsCount > 10
      ? "popular"
      : "new";

  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onStart}
      className="group text-left bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-[#1687df]/30 hover:-translate-y-0.5 transition-all duration-300 p-5 flex flex-col"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#1687df]/10 text-[#1687df] px-2 py-0.5 rounded-md">
            {exam.category}
          </span>
          {exam.year && (
            <span className="text-[10px] text-gray-400">{exam.year}</span>
          )}
        </div>
        {tone === "hot" && (
          <span className="text-[9px] font-bold uppercase tracking-wide bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">
            Hot
          </span>
        )}
        {tone === "popular" && (
          <span className="text-[9px] font-bold uppercase tracking-wide bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
            Popular
          </span>
        )}
        {tone === "new" && (
          <span className="text-[9px] font-bold uppercase tracking-wide bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
            New
          </span>
        )}
      </div>

      <h3 className="text-[15px] font-semibold text-[#0c2234] leading-snug group-hover:text-[#1687df] transition-colors">
        {exam.title}
      </h3>

      {exam.description && (
        <p className="mt-2 text-[12px] text-gray-500 line-clamp-2 leading-relaxed flex-1">
          {exam.description}
        </p>
      )}

      <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2 text-[11px]">
        <Meta icon={FaBookOpen} label={`${exam.questionCount} Qs`} />
        <Meta
          icon={FaClock}
          label={
            exam.durationMinutes > 0 ? `${exam.durationMinutes} min` : "Untimed"
          }
        />
        <Meta icon={FaUsers} label={`${exam.attemptsCount} took`} />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-[11px] text-gray-400">
          Pass mark {exam.passMark ?? 50}%
        </span>
        <span
          className={`inline-flex items-center gap-1.5 text-[12px] font-semibold transition-colors ${
            hover ? "text-[#0d76c8]" : "text-[#1687df]"
          }`}
        >
          Start exam
          <FaArrowRight className="text-[9px]" />
        </span>
      </div>
    </motion.button>
  );
};

const Meta = ({ icon: Icon, label }) => (
  <span className="inline-flex items-center gap-1.5 text-gray-500">
    <Icon className="text-[#1687df] text-[10px]" />
    <span className="truncate">{label}</span>
  </span>
);

/* ============================================================
   HOW-STEP
============================================================ */

const HowStep = ({ n, icon: Icon, title, text }) => (
  <div className="relative bg-[#f8fafc] rounded-xl border border-gray-100 p-5">
    <div className="absolute -top-3 -left-2 w-8 h-8 rounded-full bg-[#1687df] text-white text-[13px] font-bold flex items-center justify-center shadow-md">
      {n}
    </div>
    <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center mb-3 shadow-sm border border-gray-100">
      <Icon className="text-[#1687df] text-base" />
    </div>
    <h4 className="text-[14px] font-semibold text-[#0c2234] mb-1">{title}</h4>
    <p className="text-[12px] text-gray-500 leading-relaxed">{text}</p>
  </div>
);

export default PastQuestions;