// HomePage.jsx - Full replacement (adds Past Questions CTA + announcement link)
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaArrowRight,
  FaUserMd,
  FaLaptopMedical,
  FaCalculator,
  FaMoneyBillWave,
  FaBalanceScale,
  FaUserGraduate,
  FaGraduationCap,
  FaBriefcase,
  FaFlask,
  FaStethoscope,
  FaUsers,
  FaBook,
  FaGlobeAfrica,
  FaWhatsapp,
  FaQuoteLeft,
  FaQuoteRight,
  FaStar,
  FaChevronLeft,
  FaChevronRight,
  FaEnvelope,
  FaClipboardCheck,
  FaClock,
  FaCheckCircle,
  FaChartLine,
} from "react-icons/fa";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SmartChatBot from "../components/SmartChatBot";
import API from "../api/axios";

import kalveoBg from "../images/kalveo-bg.jpg";


/* ============================================================
   PRODUCT DATA - Updated with direct page routes
============================================================ */

const PRODUCTS = [
  {
    title: "Medical",
    description: "Making the dream to practice medicine a reality",
    icon: FaUserMd,
    route: "/medical",
    category: "medical",
  },
  {
    title: "Nursing",
    description: "Guiding your success from classroom to clinical",
    icon: FaLaptopMedical,
    route: "/nursing",
    category: "nursing",
  },
  {
    title: "Accounting",
    description: "Helping you pass your professional exams with confidence",
    icon: FaCalculator,
    route: "/accounting",
    category: "accounting",
  },
  {
    title: "Finance",
    description: "Preparing you for success in financial careers",
    icon: FaMoneyBillWave,
    route: "/finance",
    category: "finance",
  },
  {
    title: "High School",
    description: "Helping students prepare for the next step",
    icon: FaGraduationCap,
    route: "/high-school",
    category: "high-school",
  },
  {
    title: "Grad School",
    description: "Taking your graduate preparation to the next level",
    icon: FaUserGraduate,
    route: "/grad-school",
    category: "grad-school",
  },
  {
    title: "Legal",
    description: "Equipping you with the tools to pass the bar",
    icon: FaBalanceScale,
    route: "/legal",
    category: "legal",
  },
  {
    title: "Pharmacy",
    description: "Preparing the next generation of pharmacists",
    icon: FaFlask,
    route: "/pharmacy",
    category: "pharmacy",
  },
];


/* ============================================================
   PAST QUESTIONS BENEFITS
============================================================ */

const PAST_QUESTION_BENEFITS = [
  {
    icon: FaClipboardCheck,
    title: "Real Exam-Style Questions",
    description:
      "Practice with questions modeled on actual NCLEX, medical and pharmacy board exams.",
  },
  {
    icon: FaClock,
    title: "Instant Scoring",
    description:
      "See your score the moment you submit — no waiting, no email, no login required.",
  },
  {
    icon: FaCheckCircle,
    title: "Detailed Explanations",
    description:
      "Every answer comes with a clear explanation so you learn from mistakes, not just count them.",
  },
  {
    icon: FaChartLine,
    title: "Track Your Progress",
    description:
      "Retake sets as often as you like. Watch your score climb as your weak areas improve.",
  },
];


/* ============================================================
   FOOTER PRODUCT COLUMNS
============================================================ */

const FOOTER_PRODUCTS = [
  {
    title: "Medical",
    items: [
      "Medical Licensing",
      "International Medical",
      "Medical Education",
      "Clinical Research",
    ],
  },
  {
    title: "Nursing",
    items: [
      "NCLEX-RN",
      "NCLEX-PN",
      "Nursing Education",
      "Clinical Nursing",
    ],
  },
  {
    title: "Pharmacy",
    items: [
      "Pharmacology",
      "Pharmacy Exams",
      "Clinical Pharmacy",
      "Pharmacy Education",
    ],
  },
  {
    title: "Programs",
    items: [
      "Healthcare",
      "Public Health",
      "Allied Health",
      "Professional Development",
    ],
  },
  {
    title: "Resources",
    items: [
      "For Students",
      "For Educators",
      "Blog",
      "Study Resources",
    ],
  },
];


/* ============================================================
   HOME PAGE
============================================================ */

const HomePage = () => {
  const navigate = useNavigate();

  const [userInfo, setUserInfo] = useState({
    userId: null,
    userName: "Guest",
  });

  const [testimonials, setTestimonials] = useState([]);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);

  /* ----------------------------------------------------------
     User information
  ---------------------------------------------------------- */

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

    if (!token || !user) return;

    try {
      const userData = JSON.parse(user);

      setUserInfo({
        userId: userData._id || userData.id,
        userName:
          userData.name ||
          userData.email?.split("@")[0] ||
          "Student",
      });
    } catch (error) {
      console.error("Error parsing user data:", error);
    }
  }, []);

  /* ----------------------------------------------------------
     Fetch Testimonials from API - FIXED
  ---------------------------------------------------------- */

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        setLoading(true);

        const response = await API.get("/testimonials");
        console.log("Fetched testimonials:", response.data);

        const data = Array.isArray(response.data) ? response.data : [];
        const approvedTestimonials = data.filter((t) => t.status === "approved");

        console.log("Approved testimonials:", approvedTestimonials);
        setTestimonials(approvedTestimonials);

        if (approvedTestimonials.length > 0) {
          setCurrentTestimonial(0);
        }
      } catch (error) {
        console.error("Error fetching testimonials:", error);
        setTestimonials([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTestimonials();
  }, []);

  /* ----------------------------------------------------------
     Testimonial Auto-Slide - FIXED: Only auto-slide if not paused
  ---------------------------------------------------------- */

  useEffect(() => {
    // Clear any existing interval first
    let interval = null;

    if (!isPaused && testimonials.length > 0) {
      interval = setInterval(() => {
        setCurrentTestimonial((prev) =>
          prev === testimonials.length - 1 ? 0 : prev + 1
        );
      }, 5000);
    }

    // Cleanup function to clear interval
    return () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
  }, [isPaused, testimonials.length]);

  const goToTestimonial = (index) => {
    setCurrentTestimonial(index);
  };

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) =>
      prev === testimonials.length - 1 ? 0 : prev + 1
    );
  };

  const prevTestimonial = () => {
    setCurrentTestimonial((prev) =>
      prev === 0 ? testimonials.length - 1 : prev - 1
    );
  };

  /* ----------------------------------------------------------
     Helper function to get initials
  ---------------------------------------------------------- */

  const getInitials = (name) => {
    if (!name) return "?";
    const nameParts = name.trim().split(" ");
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    }
    return (
      nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)
    ).toUpperCase();
  };

  /* ----------------------------------------------------------
     Helper function to get color based on name
  ---------------------------------------------------------- */

  const getAvatarColor = (name) => {
    const colors = [
      "bg-blue-500",
      "bg-purple-500",
      "bg-green-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-pink-500",
      "bg-teal-500",
      "bg-orange-500",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  /* ----------------------------------------------------------
     WhatsApp
  ---------------------------------------------------------- */

  const handleWhatsAppClick = () => {
    const phoneNumber = "233549556116";

    const message = encodeURIComponent(
      "Hello! I'm interested in learning more about Alveoly E-Learning Academy. Can you help me?"
    );

    window.open(
      `https://wa.me/${phoneNumber}?text=${message}`,
      "_blank"
    );
  };

  const hasTestimonials = testimonials.length > 0;

  return (
    <div className="min-h-screen bg-white text-[#333] overflow-x-hidden">

      {/* ======================================================
          NAVBAR
      ======================================================= */}

      <Navbar />


      {/* ======================================================
          HERO SECTION
      ======================================================= */}

      <section className="relative h-[560px] md:h-[600px] overflow-hidden">

        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${kalveoBg})`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15" />

        <div className="relative z-10 h-full max-w-[1180px] mx-auto px-6 flex items-center">

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-[520px] pt-10"
          >

            <h1
              className="
                text-white
                font-medium
                text-[31px]
                sm:text-[38px]
                md:text-[43px]
                leading-[1.08]
              "
            >
              Simplifying Complex
              <br />
              Concepts for Your Success
            </h1>

            <p
              className="
                mt-3
                text-white/85
                text-[14px]
                md:text-[15px]
                leading-5
                max-w-[330px]
              "
            >
              Adaptive learning solutions
              <br />
              designed for Ghanaian students
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigate("/programs")}
                className="
                  inline-flex
                  items-center
                  gap-2
                  bg-[#f7c928]
                  hover:bg-[#eab900]
                  text-[#222]
                  px-6
                  py-3
                  rounded-full
                  text-[14px]
                  font-semibold
                  transition-colors
                "
              >
                Explore Our Programs
                <FaArrowRight className="text-[11px]" />
              </button>

              {/* NEW — Past Questions shortcut in hero */}
              <button
                onClick={() => navigate("/past-questions")}
                className="
                  inline-flex
                  items-center
                  gap-2
                  bg-white/10
                  hover:bg-white/20
                  backdrop-blur-sm
                  border
                  border-white/30
                  text-white
                  px-6
                  py-3
                  rounded-full
                  text-[14px]
                  font-semibold
                  transition-colors
                "
              >
                <FaClipboardCheck className="text-[13px]" />
                Practice Questions
              </button>
            </div>

          </motion.div>
        </div>


        {/* ====================================================
            ANNOUNCEMENT BAR
        ===================================================== */}

        <div
          className="
            absolute
            bottom-0
            left-0
            right-0
            z-20
            bg-black/70
            backdrop-blur-[2px]
            border-t
            border-white/10
          "
        >
          <div
            className="
              max-w-[1180px]
              mx-auto
              px-6
              py-2
              text-[8px]
              md:text-[9px]
              text-white/80
              flex
              items-center
              gap-2
              flex-wrap
            "
          >
            <span className="uppercase font-bold tracking-wide">
              What's New
            </span>

            <span className="w-px h-3 bg-white/30 hidden sm:inline-block" />

            <span className="flex-1 min-w-[150px]">
              Free past questions & mock exams are now open — practice and get
              instant scores.
            </span>

            <button
              onClick={() => navigate("/past-questions")}
              className="text-[#f7c928] font-semibold hover:underline ml-1 whitespace-nowrap"
            >
              Try Now
            </button>
          </div>
        </div>

      </section>


      {/* ======================================================
          PAST QUESTIONS CTA  (NEW SECTION)
      ======================================================= */}

      <section className="bg-white py-14 md:py-20 border-b border-gray-100">
        <div className="max-w-[1120px] mx-auto px-6">

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf4f7] text-[#1687df] text-[11px] font-semibold mb-3">
              <FaClipboardCheck className="text-[10px]" />
              FREE FOR EVERYONE
            </span>

            <h2 className="text-[24px] md:text-[30px] font-semibold text-[#333] leading-tight">
              Practice Past Questions Online
            </h2>

            <p className="mt-3 text-[13px] md:text-[14px] text-[#777] max-w-[620px] mx-auto leading-relaxed">
              No account needed. Open a set, answer the questions, and see your
              score immediately — with explanations for every answer.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {PAST_QUESTION_BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <motion.div
                  key={benefit.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.06 }}
                  className="bg-[#f8f9fa] rounded-xl p-6 border border-gray-100 hover:border-[#1687df]/30 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#1687df]/10 flex items-center justify-center mb-4">
                    <Icon className="text-[#1687df] text-[17px]" />
                  </div>
                  <h3 className="text-[14px] md:text-[15px] font-semibold text-[#333] mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-[12px] md:text-[13px] text-[#777] leading-relaxed">
                    {benefit.description}
                  </p>
                </motion.div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate("/past-questions")}
              className="
                inline-flex
                items-center
                gap-2
                bg-[#1687df]
                hover:bg-[#0d76c8]
                text-white
                px-8
                py-3
                rounded-full
                text-[14px]
                font-semibold
                transition-colors
                shadow-lg
                shadow-[#1687df]/20
              "
            >
              Browse Past Questions
              <FaArrowRight className="text-[11px]" />
            </button>

            <button
              onClick={() => navigate("/signup")}
              className="
                inline-flex
                items-center
                gap-2
                bg-white
                hover:bg-gray-50
                text-[#333]
                border
                border-gray-300
                px-8
                py-3
                rounded-full
                text-[14px]
                font-semibold
                transition-colors
              "
            >
              Create a Free Account
            </button>
          </div>

        </div>
      </section>


      {/* ======================================================
          PRODUCT CATEGORIES
      ======================================================= */}

      <section className="bg-white py-10 md:py-14">

        <div className="max-w-[1120px] mx-auto px-6">

          <div
            className="
              grid
              grid-cols-2
              md:grid-cols-4
              gap-x-8
              gap-y-9
            "
          >

            {PRODUCTS.map((product, index) => {

              const Icon = product.icon;

              return (
                <motion.button
                  key={product.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.04,
                  }}
                  onClick={() => navigate(product.route)}
                  className="
                    group
                    text-center
                    focus:outline-none
                  "
                >

                  <div className="flex justify-center mb-3">

                    <Icon
                      className="
                        text-[#1687df]
                        text-[32px]
                        md:text-[38px]
                        group-hover:scale-110
                        transition-transform
                      "
                    />

                  </div>

                  <h3
                    className="
                      text-[#1687df]
                      text-[16px]
                      md:text-[18px]
                      font-semibold
                    "
                  >
                    {product.title}
                  </h3>

                  <p
                    className="
                      mt-2
                      text-[12px]
                      md:text-[13px]
                      leading-[1.4]
                      text-[#777]
                      max-w-[180px]
                      mx-auto
                      min-h-[32px]
                    "
                  >
                    {product.description}
                  </p>

                  <span
                    className="
                      inline-flex
                      items-center
                      gap-2
                      mt-3
                      text-[#1687df]
                      text-[13px]
                      md:text-[14px]
                      font-semibold
                      group-hover:underline
                    "
                  >
                    Get Started
                    <FaArrowRight className="text-[10px]" />
                  </span>

                </motion.button>
              );
            })}

          </div>

        </div>
      </section>


      {/* ======================================================
          STUDENT TESTIMONIALS
      ======================================================= */}

      <section className="bg-white py-16 md:py-20">

        <div className="max-w-[900px] mx-auto px-6">

          <h2
            className="
              text-center
              text-[#555]
              font-normal
              text-[23px]
              md:text-[29px]
              mb-4
            "
          >
            What Our Students Say
          </h2>

          <p className="text-center text-[11px] md:text-[12px] text-[#777] mb-10">
            Real stories from students across Ghana who achieved their goals with Alveoly
          </p>

          {loading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1687df]"></div>
            </div>
          )}

          {!loading && !hasTestimonials && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🌟</div>
              <p className="text-[#777] text-[15px]">
                No testimonials yet. Be the first to share your experience!
              </p>
            </div>
          )}

          {hasTestimonials && (
            <div
              className="relative"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >

              <div className="flex justify-center items-center gap-2 mb-8">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToTestimonial(index)}
                    className={`
                      transition-all duration-300 rounded-full
                      ${index === currentTestimonial
                        ? "w-8 h-[2px] bg-[#1687df]"
                        : "w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400"
                      }
                    `}
                    aria-label={`Go to testimonial ${index + 1}`}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentTestimonial}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.4 }}
                  className="bg-[#f8f9fa] rounded-xl p-8 md:p-10 shadow-sm border border-gray-100"
                >
                  <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">

                    <div className="flex-shrink-0">
                      <div
                        className={`
                          w-16 h-16 md:w-20 md:h-20 rounded-full
                          ${getAvatarColor(
                            testimonials[currentTestimonial].name || "Student"
                          )}
                          flex items-center justify-center text-white font-bold text-xl md:text-2xl
                          border-2 border-[#1687df]
                        `}
                      >
                        {getInitials(
                          testimonials[currentTestimonial].name || "Student"
                        )}
                      </div>
                    </div>

                    <div className="flex-1 text-center md:text-left">

                      <div className="text-[#1687df] opacity-30 mb-2">
                        <FaQuoteLeft className="inline text-xl" />
                      </div>

                      <p className="text-[13px] md:text-[15px] leading-relaxed text-[#555] italic mb-4">
                        "
                        {testimonials[currentTestimonial].feedback ||
                          testimonials[currentTestimonial].quote}
                        "
                      </p>

                      <div className="text-[#1687df] opacity-30 mb-3">
                        <FaQuoteRight className="inline text-xl" />
                      </div>

                      <div className="flex justify-center md:justify-start gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <FaStar
                            key={i}
                            className={`text-[12px] ${
                              i <
                              (testimonials[currentTestimonial].rating || 5)
                                ? "text-[#f7c928]"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>

                      <h4 className="text-[14px] font-semibold text-[#333]">
                        {testimonials[currentTestimonial].name ||
                          "Anonymous Student"}
                      </h4>

                      <p className="text-[10px] text-[#777]">
                        {testimonials[currentTestimonial].course ||
                          "Student"}
                      </p>

                    </div>
                  </div>

                  <div className="flex justify-center gap-4 mt-6">
                    <button
                      onClick={prevTestimonial}
                      className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:bg-[#1687df] hover:text-white hover:border-[#1687df] flex items-center justify-center transition-colors text-[#333] text-xs"
                      aria-label="Previous testimonial"
                    >
                      <FaChevronLeft />
                    </button>

                    <button
                      onClick={nextTestimonial}
                      className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:bg-[#1687df] hover:text-white hover:border-[#1687df] flex items-center justify-center transition-colors text-[#333] text-xs"
                      aria-label="Next testimonial"
                    >
                      <FaChevronRight />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>

            </div>
          )}
        </div>
      </section>


      {/* ======================================================
          MAIN VALUE SECTION - FIXED RESPONSIVE TEXT
      ======================================================= */}

      <section className="bg-[#f7f7f7] py-20 md:py-28">

        <div className="max-w-[900px] mx-auto px-6 text-center">

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="
              text-[#555]
              font-normal
              text-[20px]
              sm:text-[23px]
              md:text-[29px]
              leading-[1.4]
              sm:leading-[1.3]
              md:leading-[1.2]
            "
          >
            <span className="block">Empowering students and professionals</span>
            <span className="block">with the tools they need to excel</span>
            <span className="block">in their academic journey.</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="
              mt-6
              text-[11px]
              sm:text-[12px]
              md:text-[13px]
              leading-5
              md:leading-6
              text-[#777]
              max-w-[670px]
              mx-auto
              px-4
              sm:px-0
            "
          >
            At Alveoly, we offer comprehensive learning tools,
            expert-led educational resources, and flexible
            preparation programs designed to help healthcare
            and science students in Ghana achieve their academic
            and professional goals.
          </motion.p>

        </div>

      </section>


      {/* ======================================================
          JOIN US SECTION - FIXED MOBILE TEXT WRAPPING
      ======================================================= */}

      <section className="bg-[#edf4f7]">
        <div className="max-w-[1180px] mx-auto grid md:grid-cols-2">

          <div className="min-h-[300px] md:min-h-[380px]">
            <img
              src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1400&q=85"
              alt="African nursing students learning together"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="bg-[#17364d] text-white flex items-center px-6 sm:px-8 py-10 md:px-12 md:py-12">
            <div className="w-full max-w-[430px]">

              <h2 className="text-xl sm:text-2xl md:text-[25px] font-normal leading-[1.3] md:leading-[1.25]">
                <span className="block">Ready to Make Your Learning</span>
                <span className="block">and Exam Practice Easy</span>
                <span className="block">at Your Doorsteps?</span>
              </h2>

              <p className="mt-4 md:mt-5 text-xs sm:text-sm md:text-[12px] leading-relaxed md:leading-5 text-white/75 max-w-full break-words">
                Join our passionate team of educators and innovators who are
                dedicated to creating meaningful learning experiences for
                students across Ghana and beyond.
              </p>

              <div className="mt-5 md:mt-6 flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
                <button
                  onClick={() => navigate("/contact_us")}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f7c928] hover:bg-[#eab900] text-[#222] px-5 sm:px-6 py-2.5 text-xs sm:text-[11px] font-medium transition-colors w-full sm:w-auto whitespace-nowrap"
                >
                  <FaEnvelope className="text-xs sm:text-[12px]" />
                  Contact Us
                </button>

                <button
                  onClick={() => navigate("/careers")}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1687df] hover:bg-[#0d76c8] px-5 sm:px-6 py-2.5 text-xs sm:text-[11px] font-medium transition-colors w-full sm:w-auto whitespace-nowrap"
                >
                  Join Our Team
                  <FaArrowRight className="text-[8px]" />
                </button>
              </div>

            </div>
          </div>

        </div>
      </section>


      {/* ======================================================
          EXPLORE ALL PRODUCTS
      ======================================================= */}

      <section className="bg-[#0c2234] text-white py-12 md:py-14">

        <div className="max-w-[1050px] mx-auto px-6">

          <div className="text-center mb-9">

            <h2
              className="
                text-[20px]
                md:text-[23px]
                font-normal
              "
            >
              Explore All Alveoly Programs
            </h2>

            <p className="text-[9px] text-white/50 mt-1">
              Select your area of study
            </p>

          </div>

          <div
            className="
              grid
              grid-cols-2
              sm:grid-cols-3
              md:grid-cols-5
              gap-x-8
              gap-y-8
            "
          >

            {FOOTER_PRODUCTS.map((column) => (

              <div key={column.title}>

                <h3
                  className="
                    text-[10px]
                    md:text-[11px]
                    font-semibold
                    text-white
                    mb-3
                  "
                >
                  {column.title}
                </h3>

                <div className="space-y-1.5">

                  {column.items.map((item) => (

                    <button
                      key={item}
                      onClick={() => navigate("/programs")}
                      className="
                        block
                        text-left
                        text-[8px]
                        md:text-[9px]
                        text-white/55
                        hover:text-white
                        transition-colors
                      "
                    >
                      {item}
                    </button>

                  ))}

                </div>

              </div>

            ))}

          </div>

        </div>
      </section>


      {/* ======================================================
          FOOTER
      ======================================================= */}

      <Footer />


      {/* ======================================================
          SMART CHAT & WHATSAPP
      ======================================================= */}

      <motion.button
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleWhatsAppClick}
        aria-label="Chat with us on WhatsApp"
        className="
          fixed
          bottom-28
          md:bottom-32
          right-5
          z-[9999]
          w-14
          h-14
          rounded-full
          bg-[#25D366]
          text-white
          shadow-2xl
          flex
          items-center
          justify-center
          hover:shadow-[0_0_30px_rgba(37,211,102,0.5)]
          transition-all
          duration-300
        "
      >
        <span className="absolute inset-0 rounded-full animate-ping bg-[#25D366] opacity-75" />
        <span className="absolute inset-0 rounded-full animate-pulse bg-[#25D366] opacity-50" />
        <FaWhatsapp className="text-2xl relative z-10" />
      </motion.button>

      <div className="fixed bottom-20 md:bottom-24 right-0 z-[9998]">
        <SmartChatBot
          userId={userInfo.userId}
          userName={userInfo.userName}
        />
      </div>

    </div>
  );
};

export default HomePage;