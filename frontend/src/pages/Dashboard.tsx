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
  const [profileSaved, setProfileSaved] = useState(false);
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
    const jobs = (user.role === "veteran"
      ? [
          { id: "j1", title: "Senior Full Stack Engineer", meta: "TechNova Labs · Bengaluru, IN · ₹18 LPA" },
          { id: "j2", title: "Machine Learning Lead", meta: "DataPulse AI · Hyderabad, IN · ₹24 LPA" },
        ]
      : [
          { id: "j1", title: "Frontend Developer Intern", meta: "TechNova Labs · Bengaluru, IN · ₹25,000 / mo" },
          { id: "j2", title: "Junior Machine Learning Engineer", meta: "DataPulse AI · Hyderabad, IN · ₹6.5 LPA" },
        ]
    ).filter((j) => j.title.toLowerCase().includes(jobSearch.toLowerCase()));

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <h1 className="font-display text-[22px] font-bold text-on-surface">Job Openings Near You</h1>
        <input
          type="search"
          value={jobSearch}
          onChange={(e) => setJobSearch(e.target.value)}
          placeholder="Enter your address/city or role..."
          className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
        />
        <div className="space-y-3">
          {jobs.map((j) => {
            const applied = appliedJobs.includes(j.id);
            return (
              <article key={j.id} className="border border-outline-variant rounded-[10px] p-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[15px] font-semibold text-on-surface">{j.title}</h2>
                  <p className="text-[13px] text-on-surface-variant">{j.meta}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAppliedJobs((prev) => [...prev, j.id])}
                  className={`px-5 py-2 rounded-[10px] text-[13px] font-medium ${
                    applied ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-container"
                  }`}
                >
                  {applied ? "Applied" : "Apply Now"}
                </button>
              </article>
            );
          })}
        </div>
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
          <input type="text" defaultValue={user.full_name} placeholder="Full Name *" className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm" />
          <input type="url" placeholder="Portfolio Website" className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm" />
          <input type="text" placeholder="Professional Headline" className="px-4 py-2.5 rounded-[10px] border border-primary text-sm" />
          <input type="url" placeholder="GitHub URL" className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm" />
          <input type="email" defaultValue={user.email} placeholder="Email" className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm" />
          <input type="url" placeholder="LinkedIn URL" className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm" />
          <button type="submit" className="md:col-span-2 py-3 rounded-[10px] bg-primary text-white font-semibold text-sm hover:bg-primary-container">
            Save Profile &amp; Generate AI Optimized Summary
          </button>
        </form>
      </section>
    );
  }

  if (activeNav === "contribution" || activeNav === "collaboration") {
    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <h1 className="font-display text-[22px] font-bold text-on-surface">Contribution &amp; Collaboration</h1>
        <div className="border border-outline-variant rounded-[10px] p-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-on-surface">AI Credit Comparison</h2>
            <p className="text-[13px] text-on-surface-variant">
              Projects: {user.project_credits} | Quiz Credits: {user.quiz_credits} | Total: {user.credits}
            </p>
          </div>
          <button type="button" className="px-4 py-2 rounded-[10px] bg-primary text-white text-[13px] font-medium inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Analyze Standing
          </button>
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
