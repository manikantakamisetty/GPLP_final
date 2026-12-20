import React, { useState } from "react";
import { UserProfile } from "../types";
import { Plus, Code2, Sparkles, Trash2 } from "lucide-react";

interface DashboardProps {
  user: UserProfile;
  activeNav: string;
}

const ROADMAP_PATHS = [
  {
    id: "web-foundations",
    badge: "In Progress",
    title: "1. Web Foundations",
    desc: "HTML5 semantics, modern CSS Grid, and JavaScript ES6+.",
    modules: [
      { id: "wf-m1", title: "Module 1: Semantic HTML5 & Accessibility", topics: ["Document landmarks & semantic tags", "Forms, labels & input validation", "ARIA roles & keyboard navigation"] },
      { id: "wf-m2", title: "Module 2: Modern CSS Grid & Flexbox", topics: ["Flexbox alignment & wrapping", "CSS Grid tracks & responsive areas", "Spacing tokens & typography scale"] },
    ],
  },
  {
    id: "mern-stack",
    badge: "Up Next",
    title: "2. Full Stack MERN",
    desc: "React components, REST APIs with Node, and MongoDB schemas.",
    modules: [
      { id: "mern-m1", title: "Module 1: React Components & Props", topics: ["JSX & reusable UI components", "Props, children & conditional rendering"] },
      { id: "mern-m2", title: "Module 2: State, Hooks & Routing", topics: ["useState & controlled forms", "useEffect & data fetching"] },
    ],
  },
  {
    id: "python-ml",
    badge: "Next Domain",
    title: "3. Python & ML Basics",
    desc: "NumPy, Pandas data wrangling, and supervised models.",
    modules: [
      { id: "ml-m1", title: "Module 1: Python Data Structures", topics: ["Lists, dicts, sets & comprehensions", "Functions, modules & virtualenvs"] },
      { id: "ml-m2", title: "Module 2: Pandas & Scikit-Learn", topics: ["DataFrames, filtering & groupby", "Train/test split & cross-validation"] },
    ],
  },
];

export const Dashboard: React.FC<DashboardProps> = ({ user, activeNav }) => {
  const [selectedPathId, setSelectedPathId] = useState("web-foundations");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([
    "Document landmarks & semantic tags",
    "Flexbox alignment & wrapping",
  ]);
  const [scheduleHours, setScheduleHours] = useState("15");
  const [checklist, setChecklist] = useState([
    { id: "1", text: "Complete HTML5, CSS Grid & JavaScript ES6+ fundamentals", done: true },
    { id: "2", text: "Publish 2 repositories on GitHub with README documentation", done: true },
    { id: "3", text: "Upload updated Resume & complete Profile details", done: false },
  ]);
  const [newCheckItem, setNewCheckItem] = useState("");
  const [courseSearch, setCourseSearch] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [appliedJobs, setAppliedJobs] = useState<string[]>([]);
  const [activeJobApply, setActiveJobApply] = useState<{ id: string; title: string; company: string } | null>(null);
  const [jobAppForm, setJobAppForm] = useState({
    fullName: user.full_name || "",
    email: user.email || "",
    phone: "",
    location: "",
    linkedin: "",
    resume: "",
    note: "",
  });

  // Profile state (shared for auto-filling job & collaboration applications)
  const [profileDetails, setProfileDetails] = useState({
    fullName: user.full_name || "",
    email: user.email || "",
    phone: "",
    portfolio: "",
    headline: "",
    github: "",
    linkedin: "",
    location: "",
    resumeName: "",
  });
  const [profileSaved, setProfileSaved] = useState(false);

  // Component 3: Filters (Domain, Credit Scope, Project/Collaboration/Quiz Credits, Experience)
  const [filterDomain, setFilterDomain] = useState("all");
  const [filterCreditScope, setFilterCreditScope] = useState<"all" | "domain">("all");
  const [minProjectCredits, setMinProjectCredits] = useState(0);
  const [minCollabCredits, setMinCollabCredits] = useState(0);
  const [minQuizCredits, setMinQuizCredits] = useState(0);
  const [filterExperience, setFilterExperience] = useState("all");

  // Collaboration / Contribution state
  const [collabSearch, setCollabSearch] = useState("");
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [collabProjects, setCollabProjects] = useState([
    {
      id: "c1",
      name: "OpenPlacement AI",
      domain: "Machine Learning",
      requirements: "Python, FastAPI, RAG",
      desc: "AI resume scorer and interview prep tracker for campus placements.",
      github: "https://github.com/example/openplacement-ai",
      minProject: 10,
      minCollab: 5,
      minQuiz: 5,
      experience: "Intern / 0-1 yrs",
      applied: false,
    },
    {
      id: "c2",
      name: "SmartCampus Portal",
      domain: "Web Development",
      requirements: "React, TypeScript, Supabase",
      desc: "Student study group scheduler and peer resource sharing hub.",
      github: "https://github.com/example/smartcampus",
      minProject: 0,
      minCollab: 0,
      minQuiz: 5,
      experience: "1-3 yrs",
      applied: false,
    },
  ]);
  const [newCollab, setNewCollab] = useState({
    name: "",
    domain: "Web Development",
    requirements: "",
    desc: "",
    github: "",
    experience: "Intern / 0-1 yrs",
  });
  const [activeCollabApply, setActiveCollabApply] = useState<{ id: string; name: string } | null>(null);
  const [collabAppForm, setCollabAppForm] = useState({
    fullName: user.full_name || "",
    email: user.email || "",
    github: "",
    linkedin: "",
    note: "",
  });

  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [communityModal, setCommunityModal] = useState(false);
  const [communityProjects, setCommunityProjects] = useState<Array<{ name: string; desc: string; github: string }>>([]);
  const [commForm, setCommForm] = useState({ name: "", desc: "", github: "" });

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));
  };

  if (activeNav === "roadmap") {
    const activePath = ROADMAP_PATHS.find((p) => p.id === selectedPathId) || ROADMAP_PATHS[0];
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Learning Roadmap</h1>
            <p className="text-sm text-on-surface-variant">
              Click any path to explore its modules and select topics across paths to build your schedule.
            </p>
          </div>
          <span className="px-4 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
            Phase 1 of 4
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROADMAP_PATHS.map((p) => {
            const active = p.id === selectedPathId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPathId(p.id)}
                className={`text-left rounded-[10px] p-4 border transition-colors flex flex-col justify-between gap-2 ${
                  active
                    ? "border-primary bg-primary-soft/40"
                    : "border-outline-variant bg-surface-card hover:border-primary"
                }`}
              >
                <div>
                  <span className={`text-xs font-medium ${active ? "text-primary" : "text-outline"}`}>{p.badge}</span>
                  <h2 className="font-display text-[15px] font-semibold text-on-surface mt-0.5">{p.title}</h2>
                  <p className="text-[13px] text-on-surface-variant mt-1">{p.desc}</p>
                </div>
                <span className="font-mono text-[13px] text-primary">{p.modules.length} Modules</span>
              </button>
            );
          })}
        </div>

        <div className="border border-outline-variant bg-surface rounded-[10px] p-4 flex items-center justify-between">
          <span className="text-[13px] font-medium text-on-surface">
            {selectedTopics.length} topics selected
          </span>
          <button
            type="button"
            onClick={() => setSelectedTopics([])}
            className="px-3 py-1.5 rounded-[10px] border border-outline-variant bg-surface-card text-[13px] text-on-surface-variant hover:text-on-surface"
          >
            Clear Selection
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activePath.modules.map((mod) => (
            <article key={mod.id} className="border border-outline-variant rounded-[10px] p-4 space-y-2">
              <h3 className="font-display text-[15px] font-semibold text-on-surface pb-2 border-b border-outline-variant">
                {mod.title}
              </h3>
              {mod.topics.map((topic) => (
                <label key={topic} className="flex items-center gap-2.5 py-1 cursor-pointer text-[13px]">
                  <input
                    type="checkbox"
                    checked={selectedTopics.includes(topic)}
                    onChange={() => toggleTopic(topic)}
                    className="rounded border-outline text-primary focus:ring-primary"
                  />
                  <span>{topic}</span>
                </label>
              ))}
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeNav === "schedule") {
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[22px] font-bold text-on-surface">Study Schedule Generator</h1>
          <p className="text-sm text-on-surface-variant">
            Build a weekly study plan from your selected roadmap topics ({selectedTopics.length} selected).
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-medium text-on-surface">Weekly Commitment</span>
            <select
              value={scheduleHours}
              onChange={(e) => setScheduleHours(e.target.value)}
              className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
            >
              <option value="10">10 hours / week</option>
              <option value="15">15 hours / week</option>
              <option value="20">20 hours / week</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(selectedTopics.length > 0 ? selectedTopics : ["React Components & State", "Python & ML Basics"]).map((t, i) => (
            <article key={t} className="border border-outline-variant rounded-[10px] p-4 bg-surface">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-primary font-medium">{["Mon - Tue", "Wed - Thu", "Fri - Sat"][i % 3]}</span>
                <span className="font-mono text-outline">{Math.max(2, Math.round(Number(scheduleHours) / 3))} hrs</span>
              </div>
              <h3 className="font-display text-[15px] font-semibold text-on-surface">{t}</h3>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeNav === "checklist") {
    const doneCount = checklist.filter((c) => c.done).length;
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Checklist</h1>
            <p className="text-sm text-on-surface-variant">Track your placement readiness milestones.</p>
          </div>
          <span className="px-4 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
            {doneCount} / {checklist.length} Done
          </span>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCheckItem.trim()) return;
            setChecklist((prev) => [{ id: String(Date.now()), text: newCheckItem.trim(), done: false }, ...prev]);
            setNewCheckItem("");
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={newCheckItem}
            onChange={(e) => setNewCheckItem(e.target.value)}
            placeholder="Add a custom checklist item..."
            className="flex-1 px-4 py-2 rounded-[10px] border border-outline-variant text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium inline-flex items-center gap-1">
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
        <div className="space-y-2">
          {checklist.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4 rounded-[10px] border border-outline-variant">
              <label className="flex items-center gap-3 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)))
                  }
                  className="rounded border-outline text-primary"
                />
                <span>{item.text}</span>
              </label>
              <button
                type="button"
                onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                className="text-outline hover:text-error"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (activeNav === "courses") {
    const courses = [
      { title: "Full-Stack Web Development with React & Node", provider: "Coursera", domain: "Web Development · 6 Weeks", url: "https://www.coursera.org/learn/full-stack-react" },
      { title: "Machine Learning Specialization", provider: "DeepLearning.AI", domain: "Machine Learning · 8 Weeks", url: "https://www.coursera.org/specializations/machine-learning-introduction" },
    ].filter((c) => c.title.toLowerCase().includes(courseSearch.toLowerCase()));
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[22px] font-bold text-on-surface">Online Courses</h1>
          <p className="text-sm text-on-surface-variant">Search verified courses and open direct application links.</p>
        </div>
        <input
          type="search"
          value={courseSearch}
          onChange={(e) => setCourseSearch(e.target.value)}
          placeholder="Search courses (e.g., React, Machine Learning)..."
          className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => (
            <article key={c.title} className="border border-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-primary">{c.domain}</span>
                <h2 className="font-display text-[15px] font-semibold text-on-surface mt-1">{c.title}</h2>
                <p className="text-[13px] text-on-surface-variant">{c.provider}</p>
              </div>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-center px-4 py-2 rounded-[10px] bg-primary-soft text-primary text-[13px] font-medium hover:bg-primary hover:text-white transition-colors"
              >
                Apply / Open Course
              </a>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeNav === "openings") {
    const allJobs = (user.role === "veteran"
      ? [
          {
            id: "j1",
            title: "Senior Full Stack Engineer",
            company: "TechNova Labs",
            meta: "TechNova Labs · Bengaluru, IN · ₹18 LPA",
            domain: "Web Development",
            experience: "3+ yrs",
            reqProject: 10,
            reqCollab: 10,
            reqQuiz: 10,
          },
          {
            id: "j2",
            title: "Machine Learning Lead",
            company: "DataPulse AI",
            meta: "DataPulse AI · Hyderabad, IN · ₹24 LPA",
            domain: "Machine Learning",
            experience: "3+ yrs",
            reqProject: 20,
            reqCollab: 10,
            reqQuiz: 10,
          },
        ]
      : [
          {
            id: "j1",
            title: "Frontend Developer Intern",
            company: "TechNova Labs",
            meta: "TechNova Labs · Bengaluru, IN · ₹25,000 / mo",
            domain: "Web Development",
            experience: "Intern / 0-1 yrs",
            reqProject: 0,
            reqCollab: 0,
            reqQuiz: 5,
          },
          {
            id: "j2",
            title: "Junior Machine Learning Engineer",
            company: "DataPulse AI",
            meta: "DataPulse AI · Hyderabad, IN · ₹6.5 LPA",
            domain: "Machine Learning",
            experience: "1-3 yrs",
            reqProject: 15,
            reqCollab: 5,
            reqQuiz: 5,
          },
        ]
    );

    const jobs = allJobs.filter((j) => {
      const matchesSearch =
        j.title.toLowerCase().includes(jobSearch.toLowerCase()) ||
        j.meta.toLowerCase().includes(jobSearch.toLowerCase());
      const matchesDomain = filterDomain === "all" || j.domain === filterDomain;
      const matchesExp = filterExperience === "all" || j.experience === filterExperience;
      const matchesCredits =
        j.reqProject >= minProjectCredits &&
        j.reqCollab >= minCollabCredits &&
        j.reqQuiz >= minQuizCredits;
      return matchesSearch && matchesDomain && matchesExp && matchesCredits;
    });

    const openJobApplication = (job: { id: string; title: string; company: string }) => {
      setActiveJobApply(job);
      setJobAppForm({
        fullName: profileDetails.fullName || user.full_name || "",
        email: profileDetails.email || user.email || "",
        phone: profileDetails.phone || "",
        location: profileDetails.location || "",
        linkedin: profileDetails.linkedin || "",
        resume: profileDetails.resumeName || profileDetails.portfolio || "",
        note: "",
      });
    };

    const submitJobApplication = (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeJobApply) return;
      setAppliedJobs((prev) => (prev.includes(activeJobApply.id) ? prev : [...prev, activeJobApply.id]));
      setActiveJobApply(null);
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <h1 className="font-display text-[22px] font-bold text-on-surface">Job Openings Near You</h1>

        {/* Component 3: Search + Multi-criteria Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <input
            type="search"
            value={jobSearch}
            onChange={(e) => setJobSearch(e.target.value)}
            placeholder="Search role or city..."
            className="md:col-span-2 px-3 py-2 rounded-[10px] border border-outline-variant text-sm"
          />
          <select
            aria-label="Filter by Domain"
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
          >
            <option value="all">All Domains</option>
            <option value="Web Development">Web Development</option>
            <option value="Machine Learning">Machine Learning</option>
          </select>
          <select
            aria-label="Filter by Experience"
            value={filterExperience}
            onChange={(e) => setFilterExperience(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
          >
            <option value="all">All Experience</option>
            <option value="Intern / 0-1 yrs">Intern / 0-1 yrs</option>
            <option value="1-3 yrs">1-3 yrs</option>
            <option value="3+ yrs">3+ yrs</option>
          </select>
          <select
            aria-label="Credit Scope"
            value={filterCreditScope}
            onChange={(e) => setFilterCreditScope(e.target.value as "all" | "domain")}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
          >
            <option value="all">Credits: All Domains</option>
            <option value="domain">Credits: Domain Specific</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setFilterDomain("all");
              setFilterExperience("all");
              setMinProjectCredits(0);
              setMinCollabCredits(0);
              setMinQuizCredits(0);
              setJobSearch("");
            }}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-xs font-medium text-on-surface-variant hover:text-on-surface"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-surface p-3 rounded-[10px] border border-outline-variant">
          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-on-surface-variant font-medium">Min Project Credits:</span>
            <input
              type="number"
              min={0}
              value={minProjectCredits}
              onChange={(e) => setMinProjectCredits(Number(e.target.value) || 0)}
              className="w-20 px-2 py-1 rounded border border-outline-variant text-xs font-mono"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-on-surface-variant font-medium">Min Collab Credits:</span>
            <input
              type="number"
              min={0}
              value={minCollabCredits}
              onChange={(e) => setMinCollabCredits(Number(e.target.value) || 0)}
              className="w-20 px-2 py-1 rounded border border-outline-variant text-xs font-mono"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-on-surface-variant font-medium">Min Quiz Credits:</span>
            <input
              type="number"
              min={0}
              value={minQuizCredits}
              onChange={(e) => setMinQuizCredits(Number(e.target.value) || 0)}
              className="w-20 px-2 py-1 rounded border border-outline-variant text-xs font-mono"
            />
          </label>
        </div>

        <div className="space-y-3">
          {jobs.map((j) => {
            const applied = appliedJobs.includes(j.id);
            return (
              <article key={j.id} className="border border-outline-variant rounded-[10px] p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary text-[11px] font-medium">
                      {j.domain}
                    </span>
                    <span className="text-[11px] text-outline">{j.experience}</span>
                  </div>
                  <h2 className="font-display text-[15px] font-semibold text-on-surface">{j.title}</h2>
                  <p className="text-[13px] text-on-surface-variant">{j.meta}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openJobApplication(j)}
                  className={`px-5 py-2 rounded-[10px] text-[13px] font-medium shrink-0 ${
                    applied ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-container"
                  }`}
                >
                  {applied ? "Applied (Edit)" : "Apply Now"}
                </button>
              </article>
            );
          })}
          {jobs.length === 0 && (
            <p className="text-sm text-on-surface-variant py-4 text-center">
              No job openings match your current filters.
            </p>
          )}
        </div>

        {/* Component 1: Editable Profile-Autofilled Job Application Dialog */}
        {activeJobApply && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-apply-dialog-title"
            className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6"
          >
            <div className="w-full max-w-xl bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl">
              <form onSubmit={submitJobApplication} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-primary">Job Application</span>
                    <h2 id="job-apply-dialog-title" className="font-display text-lg font-bold text-on-surface">
                      Apply for {activeJobApply.title} at {activeJobApply.company}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveJobApply(null)}
                    className="text-xs font-medium text-outline hover:text-on-surface"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs bg-primary-soft text-primary px-3 py-2 rounded-[10px]">
                  Auto-filled from your Profile details. You can edit any field below before submitting.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={jobAppForm.fullName}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, fullName: e.target.value })}
                    placeholder="Full Name *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={jobAppForm.email}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, email: e.target.value })}
                    placeholder="Email *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={jobAppForm.phone}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, phone: e.target.value })}
                    placeholder="Phone *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="text"
                    value={jobAppForm.location}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, location: e.target.value })}
                    placeholder="Location (City, Country)"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="url"
                    value={jobAppForm.linkedin}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, linkedin: e.target.value })}
                    placeholder="LinkedIn URL"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={jobAppForm.resume}
                    onChange={(e) => setJobAppForm({ ...jobAppForm, resume: e.target.value })}
                    placeholder="Resume filename or Portfolio URL *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={jobAppForm.note}
                  onChange={(e) => setJobAppForm({ ...jobAppForm, note: e.target.value })}
                  placeholder="Cover note or relevant projects..."
                  className="w-full px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                />
                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveJobApply(null)}
                    className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (activeNav === "profile") {
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-[22px] font-bold text-on-surface">LinkedIn Profile Details</h1>
          {profileSaved && (
            <span className="px-4 py-1 rounded-full bg-success-soft text-success text-xs font-medium">Profile Saved</span>
          )}
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setProfileSaved(true);
          }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <input
            type="text"
            value={profileDetails.fullName}
            onChange={(e) => setProfileDetails({ ...profileDetails, fullName: e.target.value })}
            placeholder="Full Name *"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="url"
            value={profileDetails.portfolio}
            onChange={(e) => setProfileDetails({ ...profileDetails, portfolio: e.target.value })}
            placeholder="Portfolio Website"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="text"
            value={profileDetails.headline}
            onChange={(e) => setProfileDetails({ ...profileDetails, headline: e.target.value })}
            placeholder="Professional Headline"
            className="px-4 py-2.5 rounded-[10px] border border-primary text-sm"
          />
          <input
            type="url"
            value={profileDetails.github}
            onChange={(e) => setProfileDetails({ ...profileDetails, github: e.target.value })}
            placeholder="GitHub URL"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="email"
            value={profileDetails.email}
            onChange={(e) => setProfileDetails({ ...profileDetails, email: e.target.value })}
            placeholder="Email"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="tel"
            value={profileDetails.phone}
            onChange={(e) => setProfileDetails({ ...profileDetails, phone: e.target.value })}
            placeholder="Phone"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="url"
            value={profileDetails.linkedin}
            onChange={(e) => setProfileDetails({ ...profileDetails, linkedin: e.target.value })}
            placeholder="LinkedIn URL"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <input
            type="text"
            value={profileDetails.location}
            onChange={(e) => setProfileDetails({ ...profileDetails, location: e.target.value })}
            placeholder="Location (City, Country)"
            className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
          />
          <button type="submit" className="md:col-span-2 py-3 rounded-[10px] bg-primary text-white font-semibold text-sm hover:bg-primary-container">
            Save Profile &amp; Generate AI Optimized Summary
          </button>
        </form>
      </section>
    );
  }

  if (activeNav === "contribution" || activeNav === "collaboration") {
    const filteredCollab = collabProjects.filter((p) => {
      const q = collabSearch.toLowerCase();
      const matchesSearch =
        p.name.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.requirements.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q);
      const matchesDomain = filterDomain === "all" || p.domain === filterDomain;
      const matchesExp = filterExperience === "all" || p.experience === filterExperience;
      const matchesCredits =
        p.minProject >= minProjectCredits &&
        p.minCollab >= minCollabCredits &&
        p.minQuiz >= minQuizCredits;
      return matchesSearch && matchesDomain && matchesExp && matchesCredits;
    });

    const openCollabApply = (proj: { id: string; name: string }) => {
      setActiveCollabApply(proj);
      setCollabAppForm({
        fullName: profileDetails.fullName || user.full_name || "",
        email: profileDetails.email || user.email || "",
        github: profileDetails.github || "",
        linkedin: profileDetails.linkedin || "",
        note: "",
      });
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Contribution &amp; Collaboration</h1>
            <p className="text-sm text-on-surface-variant">
              Search projects to collaborate on or post your own project for contributors.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCollabModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container"
          >
            <Plus className="w-4 h-4" /> Post Project for Collaboration
          </button>
        </header>

        <div className="border border-outline-variant rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-on-surface">AI Credit Comparison</h2>
            <p className="text-[13px] text-on-surface-variant">
              Project Credits: {user.project_credits} | Collaboration Credits: {user.collaboration_credits} | Quiz Credits: {user.quiz_credits}
            </p>
          </div>
          <button type="button" className="px-4 py-2 rounded-[10px] bg-primary text-white text-[13px] font-medium inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Analyze Standing
          </button>
        </div>

        {/* Search & Filter Collaboration Projects */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="search"
            value={collabSearch}
            onChange={(e) => setCollabSearch(e.target.value)}
            placeholder="Search projects to collaborate..."
            className="md:col-span-2 px-3 py-2 rounded-[10px] border border-outline-variant text-sm"
          />
          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
          >
            <option value="all">All Domains</option>
            <option value="Web Development">Web Development</option>
            <option value="Machine Learning">Machine Learning</option>
          </select>
          <select
            value={filterExperience}
            onChange={(e) => setFilterExperience(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
          >
            <option value="all">All Experience</option>
            <option value="Intern / 0-1 yrs">Intern / 0-1 yrs</option>
            <option value="1-3 yrs">1-3 yrs</option>
            <option value="3+ yrs">3+ yrs</option>
          </select>
        </div>

        <div className="space-y-3">
          {filteredCollab.map((p) => (
            <article key={p.id} className="border border-outline-variant rounded-[10px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-medium">{p.domain}</span>
                  <span className="text-xs text-outline">{p.experience}</span>
                </div>
                <h3 className="font-display text-[15px] font-semibold text-on-surface">{p.name}</h3>
                <p className="text-[13px] text-on-surface-variant">{p.desc}</p>
                <p className="text-xs text-on-surface">
                  <span className="font-medium">Requirements:</span> {p.requirements}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCollabApply({ id: p.id, name: p.name })}
                className={`px-5 py-2 rounded-[10px] text-[13px] font-medium shrink-0 ${
                  p.applied ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-container"
                }`}
              >
                {p.applied ? "Applied" : "Collaborate"}
              </button>
            </article>
          ))}
        </div>

        {/* Editable Collaboration Application Dialog */}
        {activeCollabApply && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="collab-apply-dialog-title"
            className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6"
          >
            <div className="w-full max-w-xl bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCollabProjects((prev) =>
                    prev.map((p) => (p.id === activeCollabApply.id ? { ...p, applied: true } : p))
                  );
                  setActiveCollabApply(null);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 id="collab-apply-dialog-title" className="font-display text-lg font-bold text-on-surface">
                    Collaborate on {activeCollabApply.name}
                  </h3>
                  <button type="button" onClick={() => setActiveCollabApply(null)} className="text-xs text-outline hover:text-on-surface">
                    Cancel
                  </button>
                </div>
                <p className="text-xs bg-primary-soft text-primary px-3 py-2 rounded-[10px]">
                  Auto-filled from your Profile details. You can edit any field below before submitting.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={collabAppForm.fullName}
                    onChange={(e) => setCollabAppForm({ ...collabAppForm, fullName: e.target.value })}
                    placeholder="Full Name *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={collabAppForm.email}
                    onChange={(e) => setCollabAppForm({ ...collabAppForm, email: e.target.value })}
                    placeholder="Email *"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="url"
                    value={collabAppForm.github}
                    onChange={(e) => setCollabAppForm({ ...collabAppForm, github: e.target.value })}
                    placeholder="GitHub URL"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                  <input
                    type="url"
                    value={collabAppForm.linkedin}
                    onChange={(e) => setCollabAppForm({ ...collabAppForm, linkedin: e.target.value })}
                    placeholder="LinkedIn URL"
                    className="px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={collabAppForm.note}
                  onChange={(e) => setCollabAppForm({ ...collabAppForm, note: e.target.value })}
                  placeholder="How would you like to contribute?"
                  className="w-full px-3 py-2 rounded-[10px] border border-outline-variant bg-surface-card text-sm"
                />
                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveCollabApply(null)}
                    className="px-4 py-2 rounded-[10px] border border-outline-variant text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container">
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Post Project for Collaboration Modal */}
        {collabModalOpen && (
          <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
            <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="font-display text-[22px] font-bold text-on-surface">Post Project for Collaboration</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCollabProjects((prev) => [
                    {
                      id: `c-${Date.now()}`,
                      name: newCollab.name,
                      domain: newCollab.domain,
                      requirements: newCollab.requirements,
                      desc: newCollab.desc,
                      github: newCollab.github,
                      minProject: 0,
                      minCollab: 0,
                      minQuiz: 0,
                      experience: newCollab.experience,
                      applied: false,
                    },
                    ...prev,
                  ]);
                  setNewCollab({
                    name: "",
                    domain: "Web Development",
                    requirements: "",
                    desc: "",
                    github: "",
                    experience: "Intern / 0-1 yrs",
                  });
                  setCollabModalOpen(false);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  value={newCollab.name}
                  onChange={(e) => setNewCollab({ ...newCollab, name: e.target.value })}
                  placeholder="Project Name"
                  className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
                />
                <select
                  value={newCollab.domain}
                  onChange={(e) => setNewCollab({ ...newCollab, domain: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
                >
                  <option value="Web Development">Web Development</option>
                  <option value="Machine Learning">Machine Learning</option>
                  <option value="Cloud Computing">Cloud Computing</option>
                </select>
                <input
                  type="text"
                  required
                  value={newCollab.requirements}
                  onChange={(e) => setNewCollab({ ...newCollab, requirements: e.target.value })}
                  placeholder="Requirements (e.g. React, FastAPI)"
                  className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={newCollab.desc}
                  onChange={(e) => setNewCollab({ ...newCollab, desc: e.target.value })}
                  placeholder="Project description..."
                  className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
                />
                <input
                  type="url"
                  required
                  value={newCollab.github}
                  onChange={(e) => setNewCollab({ ...newCollab, github: e.target.value })}
                  placeholder="https://github.com/..."
                  className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
                />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCollabModalOpen(false)}
                    className="py-2.5 rounded-[10px] border border-outline-variant text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold">
                    Publish Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (activeNav === "credits") {
    const domainList =
      user.domain_credits && Object.keys(user.domain_credits).length > 0
        ? Object.keys(user.domain_credits)
        : user.domains.length > 0
        ? user.domains
        : ["Machine Learning", "Web Development"];

    const creditRows = [
      { key: "quiz" as const, label: "Quiz Credits", totalFallback: user.quiz_credits ?? 0 },
      { key: "collaboration" as const, label: "Collaboration Credits", totalFallback: user.collaboration_credits ?? 0 },
      { key: "project" as const, label: "Project Credits", totalFallback: user.project_credits ?? 0 },
    ];

    const getCellValue = (domain: string, key: "quiz" | "collaboration" | "project") => {
      return user.domain_credits?.[domain]?.[key] ?? 0;
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header>
          <h1 className="font-display text-[22px] font-bold text-on-surface">Credits Breakdown</h1>
          <p className="text-sm text-on-surface-variant">
            Domain-wise breakdown of your Quiz, Collaboration, and Project credits.
          </p>
        </header>

        <div className="overflow-x-auto border border-outline-variant rounded-[10px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-low border-b border-outline-variant">
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  Credit Type
                </th>
                {domainList.map((domain) => (
                  <th
                    key={domain}
                    className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-on-surface"
                  >
                    {domain}
                  </th>
                ))}
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-primary">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-sm">
              {creditRows.map((row) => {
                const rowSum = domainList.reduce((acc, d) => acc + getCellValue(d, row.key), 0);
                const displayTotal = rowSum > 0 ? rowSum : row.totalFallback;
                return (
                  <tr key={row.key} className="hover:bg-surface-low/50">
                    <td className="py-3 px-4 font-medium text-on-surface">{row.label}</td>
                    {domainList.map((domain) => (
                      <td key={domain} className="py-3 px-4 font-mono tabular-nums text-on-surface-variant">
                        {getCellValue(domain, row.key)}
                      </td>
                    ))}
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums text-primary">
                      {displayTotal}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-primary-soft/40 font-semibold">
                <td className="py-3 px-4 text-on-surface">Total</td>
                {domainList.map((domain) => {
                  const colSum = creditRows.reduce((acc, r) => acc + getCellValue(domain, r.key), 0);
                  return (
                    <td key={domain} className="py-3 px-4 font-mono tabular-nums text-on-surface">
                      {colSum}
                    </td>
                  );
                })}
                <td className="py-3 px-4 font-mono tabular-nums text-primary">
                  {creditRows.reduce((acc, r) => {
                    const rowSum = domainList.reduce((s, d) => s + getCellValue(d, r.key), 0);
                    return acc + (rowSum > 0 ? rowSum : r.totalFallback);
                  }, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (activeNav === "quiz") {
    return (
      <section className="flex flex-col gap-5">
        <div className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex items-center justify-between">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Skill Assessment</h1>
            <p className="text-sm text-on-surface-variant">Test your knowledge and earn credits</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {["Basic Coding", "DSA", "Problem Solving"].map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setQuizTopic(topic);
                setQuizFeedback(null);
              }}
              className="bg-surface-card border border-outline-variant hover:border-primary rounded-2xl p-6 shadow-card font-display text-[15px] font-semibold text-on-surface"
            >
              {topic}
            </button>
          ))}
        </div>
        {quizTopic && (
          <div className="bg-surface-card border border-primary rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-on-surface">{quizTopic} Challenge</h2>
            <p className="text-sm text-on-surface-variant">
              What is the average time complexity of looking up a key in a hash map?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setQuizFeedback("Correct! +10 Credits earned.")}
                className="px-4 py-2 rounded-[10px] border border-outline-variant hover:border-primary font-mono text-sm"
              >
                O(1)
              </button>
              <button
                type="button"
                onClick={() => setQuizFeedback("Not quite — average hash map lookup is O(1).")}
                className="px-4 py-2 rounded-[10px] border border-outline-variant hover:border-primary font-mono text-sm"
              >
                O(n log n)
              </button>
            </div>
            {quizFeedback && <p className="text-sm font-medium text-success">{quizFeedback}</p>}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[22px] font-bold text-on-surface">Community Projects</h1>
        <button
          type="button"
          onClick={() => setCommunityModal(true)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container"
        >
          <Plus className="w-4 h-4" /> Create Project
        </button>
      </div>

      {communityProjects.length === 0 ? (
        <div className="bg-surface-card border border-dashed border-outline-variant rounded-2xl p-10 flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-full bg-surface-low text-outline flex items-center justify-center">
            <Code2 className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-on-surface">Create your own project now</h2>
          <p className="text-sm text-on-surface-variant">Be the first to share your work with the community!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {communityProjects.map((p, idx) => (
            <article key={idx} className="bg-surface-card border border-outline-variant rounded-2xl p-5 shadow-card space-y-2">
              <h2 className="font-display text-lg font-bold text-on-surface">{p.name}</h2>
              <p className="text-sm text-on-surface-variant">{p.desc}</p>
              <a href={p.github} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">
                View on GitHub
              </a>
            </article>
          ))}
        </div>
      )}

      {communityModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
            <h2 className="font-display text-[22px] font-bold text-on-surface">Share Your Project</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setCommunityProjects((prev) => [commForm, ...prev]);
                setCommForm({ name: "", desc: "", github: "" });
                setCommunityModal(false);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={commForm.name}
                onChange={(e) => setCommForm({ ...commForm, name: e.target.value })}
                placeholder="Project Name"
                className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
              />
              <textarea
                rows={3}
                required
                value={commForm.desc}
                onChange={(e) => setCommForm({ ...commForm, desc: e.target.value })}
                placeholder="Tell us about your project..."
                className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
              />
              <input
                type="url"
                required
                value={commForm.github}
                onChange={(e) => setCommForm({ ...commForm, github: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
              />
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button type="button" onClick={() => setCommunityModal(false)} className="py-2.5 rounded-[10px] border border-outline-variant text-sm font-semibold">
                  Cancel
                </button>
                <button type="submit" className="py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold">
                  Publish Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
