import React, { useEffect, useRef, useState } from "react";
import { UserProfile } from "../types";
import { Plus, Sparkles, Trash2, Check, ExternalLink, Award, Heart } from "lucide-react";

const ALL_DOMAINS = [
  "Web Development",
  "Machine Learning",
  "Data Science",
  "Cloud & DevOps",
  "Cybersecurity",
  "Mobile Development",
  "UI/UX Design",
  "Embedded Systems",
];

interface DashboardProps {
  user: UserProfile;
  activeNav: string;
  onUpdateUser: (user: UserProfile) => void;
  onNavigate: (nav: string) => void;
}

const DEFAULT_ROADMAP_PATHS = [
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

const DEFAULT_COMMUNITY_PROJECTS = [
  {
    id: "cp-1",
    name: "RAG Placement Copilot",
    author: "Priya Sharma",
    domains: ["Machine Learning", "Web Development"],
    desc: "Open-source resume & interview prep RAG assistant built with FastAPI and Supabase.",
    github: "https://github.com/example/rag-placement-copilot",
    projectCredits: 24,
  },
  {
    id: "cp-2",
    name: "CloudCost Monitor",
    author: "Rohan Verma",
    domains: ["Cloud & DevOps"],
    desc: "Real-time Kubernetes & AWS spend tracker with automated Slack alerts.",
    github: "https://github.com/example/cloudcost-monitor",
    projectCredits: 15,
  },
];

const DEFAULT_PENDING_REQUESTS = [
  {
    id: "req-1",
    contributor: "Ananya Rao",
    project: "OpenPlacement AI",
    message: "Added pgvector hybrid search and unit tests for RAG embeddings.",
    domains: ["Machine Learning", "Web Development"],
    awarded: 0,
  },
  {
    id: "req-2",
    contributor: "Karthik Nair",
    project: "SmartCampus Portal",
    message: "Built responsive Tailwind schedule builder component.",
    domains: ["Web Development"],
    awarded: 0,
  },
];

type AiTask = null | "roadmap" | "schedule" | "courses" | "jobs" | "quiz";

export const Dashboard: React.FC<DashboardProps> = ({ user, activeNav, onUpdateUser, onNavigate }) => {
  const saved = (user.user_state || {}) as Record<string, unknown>;
  const stateRef = useRef<Record<string, unknown>>(saved);

  const [activeAiTask, setActiveAiTask] = useState<AiTask>(null);
  const aiBusy = activeAiTask !== null;
  const aiLabel = (idle: string) => (aiBusy ? "Please wait.." : idle);

  const persistUserState = async (patch: Record<string, unknown>) => {
    const next = { ...stateRef.current, ...patch };
    stateRef.current = next;
    try {
      await fetch("/api/user/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, state: next }),
      });
    } catch {
      // Keep local state if offline
    }
  };

  // Hydrate latest per-user state on login/switch
  const [roadmapPaths, setRoadmapPaths] = useState(
    (saved.latest_roadmap as typeof DEFAULT_ROADMAP_PATHS) || DEFAULT_ROADMAP_PATHS
  );
  const [roadmapDescription, setRoadmapDescription] = useState<string>(
    (saved.roadmap_description as string) || ""
  );
  const [selectedPathId, setSelectedPathId] = useState(roadmapPaths[0]?.id || "web-foundations");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([
    "Document landmarks & semantic tags",
    "Flexbox alignment & wrapping",
  ]);
  const [scheduleHours, setScheduleHours] = useState("15");
  const [scheduleDescription, setScheduleDescription] = useState<string>(
    (saved.schedule_description as string) || ""
  );
  const [aiScheduleBlocks, setAiScheduleBlocks] = useState<Array<{ day: string; topic: string; hours: string }> | null>(
    (saved.latest_schedule as Array<{ day: string; topic: string; hours: string }>) || null
  );
  const [scheduleChecklist, setScheduleChecklist] = useState<Array<{ id: string; text: string; meta: string; done: boolean }>>(
    (saved.schedule_checklist as Array<{ id: string; text: string; meta: string; done: boolean }>) || [
      { id: "sc-1", text: "Document landmarks & semantic tags", meta: "Mon - Tue · 5 hrs", done: false },
      { id: "sc-2", text: "Flexbox alignment & wrapping", meta: "Wed - Thu · 5 hrs", done: false },
    ]
  );
  const [checklist, setChecklist] = useState<Array<{ id: string; text: string; done: boolean }>>(
    (saved.custom_checklist as Array<{ id: string; text: string; done: boolean }>) || [
      { id: "1", text: "Complete HTML5, CSS Grid & JavaScript ES6+ fundamentals", done: true },
      { id: "2", text: "Publish 2 repositories on GitHub with README documentation", done: true },
      { id: "3", text: "Upload updated Resume & complete Profile details", done: false },
    ]
  );
  const [newCheckItem, setNewCheckItem] = useState("");

  // Courses & Openings
  const [courseSearch, setCourseSearch] = useState("");
  const [aiCourses, setAiCourses] = useState<Array<{ title: string; provider: string; domain: string; url: string }> | null>(
    (saved.latest_courses as Array<{ title: string; provider: string; domain: string; url: string }>) || null
  );
  const [likedCourses, setLikedCourses] = useState<string[]>((saved.liked_courses as string[]) || []);
  const [likedCourseItems, setLikedCourseItems] = useState<Array<{ title: string; provider: string; domain: string; url: string }>>(
    (saved.liked_course_items as Array<{ title: string; provider: string; domain: string; url: string }>) || []
  );
  const [appliedCourses, setAppliedCourses] = useState<Array<{ title: string; provider: string; domain: string; url: string }>>(
    (saved.applied_courses as Array<{ title: string; provider: string; domain: string; url: string }>) || []
  );
  const [showLikedCourses, setShowLikedCourses] = useState(false);

  const [jobSearch, setJobSearch] = useState("");
  const [webJobs, setWebJobs] = useState<
    Array<{
      id: string;
      title: string;
      company: string;
      meta: string;
      domain: string;
      experience: string;
      url?: string;
      reqProject: number;
      reqCollab: number;
      reqQuiz: number;
    }>
  >((saved.latest_jobs as Array<never>) || []);
  const [likedOpenings, setLikedOpenings] = useState<string[]>((saved.liked_openings as string[]) || []);
  const [likedOpeningItems, setLikedOpeningItems] = useState<typeof webJobs>(
    (saved.liked_opening_items as typeof webJobs) || []
  );
  const [showLikedOpenings, setShowLikedOpenings] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState<string[]>((saved.applied_jobs as string[]) || []);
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

  // Profile
  const [profileDetails, setProfileDetails] = useState(
    (saved.profile_details as {
      fullName: string;
      email: string;
      phone: string;
      portfolio: string;
      headline: string;
      github: string;
      linkedin: string;
      location: string;
      resumeName: string;
    }) || {
      fullName: user.full_name || "",
      email: user.email || "",
      phone: "",
      portfolio: "",
      headline: "",
      github: "",
      linkedin: "",
      location: "",
      resumeName: "",
    }
  );
  const [profileDomains, setProfileDomains] = useState<string[]>(user.domains || []);
  const [profileSaved, setProfileSaved] = useState(false);

  // Filters
  const [filterDomain, setFilterDomain] = useState("all");
  const [filterCreditScope, setFilterCreditScope] = useState<"all" | "domain">("all");
  const [minProjectCredits, setMinProjectCredits] = useState(0);
  const [minCollabCredits, setMinCollabCredits] = useState(0);
  const [minQuizCredits, setMinQuizCredits] = useState(0);
  const [filterExperience, setFilterExperience] = useState("all");

  // Collaboration / Contribution
  const [collabSearch, setCollabSearch] = useState("");
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [collabProjects, setCollabProjects] = useState<
    Array<{
      id: string;
      name: string;
      domain: string;
      requirements: string;
      desc: string;
      github: string;
      minProject: number;
      minCollab: number;
      minQuiz: number;
      experience: string;
      applied: boolean;
      ownerEmail?: string;
    }>
  >(
    (saved.own_collaborations as Array<never>) || [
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
    ]
  );
  const [likedCollabs, setLikedCollabs] = useState<string[]>((saved.liked_collaborations as string[]) || []);
  const [showLikedCollabs, setShowLikedCollabs] = useState(false);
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

  // Pending & Accepted Contribution Requests dialogs
  const [pendingRequests, setPendingRequests] = useState<typeof DEFAULT_PENDING_REQUESTS>(
    (saved.pending_requests as typeof DEFAULT_PENDING_REQUESTS) || DEFAULT_PENDING_REQUESTS
  );
  const [acceptedRequests, setAcceptedRequests] = useState<typeof DEFAULT_PENDING_REQUESTS>(
    (saved.accepted_requests as typeof DEFAULT_PENDING_REQUESTS) || []
  );
  const [postedRequests, setPostedRequests] = useState<Array<{ id: string; projectName: string; fullName: string; email: string; note: string }>>(
    (saved.posted_requests as Array<{ id: string; projectName: string; fullName: string; email: string; note: string }>) || []
  );
  const [pendingDialogOpen, setPendingDialogOpen] = useState(false);
  const [acceptedDialogOpen, setAcceptedDialogOpen] = useState(false);
  const [awardingAcceptedId, setAwardingAcceptedId] = useState<string | null>(null);
  const [collabAwardDomains, setCollabAwardDomains] = useState<string[]>(["Web Development"]);
  const [collabAwardAmount, setCollabAwardAmount] = useState(10);

  // Quiz
  const [quizTopic, setQuizTopic] = useState<string>("Basic Coding");
  const [quizDomain, setQuizDomain] = useState<string>(user.domains[0] || "Web Development");
  const [quizLanguage, setQuizLanguage] = useState<string>("Python");
  const [quizDifficulty, setQuizDifficulty] = useState<"easy" | "moderate" | "hard">("easy");
  const [quizQuestion, setQuizQuestion] = useState<{
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
    credits: number;
    difficulty: string;
  } | null>((saved.latest_quiz as never) || null);
  const [likedQuestions, setLikedQuestions] = useState<string[]>((saved.liked_questions as string[]) || []);
  const [likedQuestionItems, setLikedQuestionItems] = useState<
    Array<{ question: string; options: string[]; correct_index: number; explanation: string; credits: number; difficulty: string }>
  >((saved.liked_question_items as Array<never>) || []);
  const [completedQuestions, setCompletedQuestions] = useState<
    Array<{ question: string; domain: string; topic: string; difficulty: string; correct: boolean; credits_earned: number }>
  >((saved.completed_questions as Array<never>) || []);
  const [showLikedQuestions, setShowLikedQuestions] = useState(false);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  // Community
  const [communityModal, setCommunityModal] = useState(false);
  const [communityProjects, setCommunityProjects] = useState<typeof DEFAULT_COMMUNITY_PROJECTS>(
    (saved.awarded_projects as typeof DEFAULT_COMMUNITY_PROJECTS) || DEFAULT_COMMUNITY_PROJECTS
  );
  const [likedProjects, setLikedProjects] = useState<string[]>((saved.liked_projects as string[]) || []);
  const [showLikedProjects, setShowLikedProjects] = useState(false);
  const [commForm, setCommForm] = useState({ name: "", desc: "", github: "", domains: ["Web Development"] });
  const [awardProjectTarget, setAwardProjectTarget] = useState<{ id: string; name: string; domains: string[] } | null>(null);
  const [awardProjectDomains, setAwardProjectDomains] = useState<string[]>(["Web Development"]);
  const [awardProjectAmount, setAwardProjectAmount] = useState(10);

  // Fetch persisted user_state when logging in / user changes
  useEffect(() => {
    fetch(`/api/user/state?email=${encodeURIComponent(user.email)}`)
      .then((r) => r.json())
      .then((data) => {
        const s = data?.state;
        if (!s || typeof s !== "object") return;
        stateRef.current = s;
        if (Array.isArray(s.latest_roadmap) && s.latest_roadmap.length > 0) setRoadmapPaths(s.latest_roadmap);
        if (typeof s.roadmap_description === "string") setRoadmapDescription(s.roadmap_description);
        if (Array.isArray(s.latest_schedule)) setAiScheduleBlocks(s.latest_schedule);
        if (typeof s.schedule_description === "string") setScheduleDescription(s.schedule_description);
        if (Array.isArray(s.latest_courses)) setAiCourses(s.latest_courses);
        if (Array.isArray(s.latest_jobs)) setWebJobs(s.latest_jobs);
        if (s.latest_quiz) setQuizQuestion(s.latest_quiz);
        if (Array.isArray(s.schedule_checklist)) setScheduleChecklist(s.schedule_checklist);
        if (Array.isArray(s.custom_checklist)) setChecklist(s.custom_checklist);
        if (Array.isArray(s.liked_courses)) setLikedCourses(s.liked_courses);
        if (Array.isArray(s.liked_course_items)) setLikedCourseItems(s.liked_course_items);
        if (Array.isArray(s.applied_courses)) setAppliedCourses(s.applied_courses);
        if (Array.isArray(s.liked_openings)) setLikedOpenings(s.liked_openings);
        if (Array.isArray(s.liked_opening_items)) setLikedOpeningItems(s.liked_opening_items);
        if (Array.isArray(s.liked_collaborations)) setLikedCollabs(s.liked_collaborations);
        if (Array.isArray(s.liked_questions)) setLikedQuestions(s.liked_questions);
        if (Array.isArray(s.liked_question_items)) setLikedQuestionItems(s.liked_question_items);
        if (Array.isArray(s.completed_questions)) setCompletedQuestions(s.completed_questions);
        if (Array.isArray(s.liked_projects)) setLikedProjects(s.liked_projects);
        if (Array.isArray(s.applied_jobs)) setAppliedJobs(s.applied_jobs);
        if (Array.isArray(s.own_collaborations)) setCollabProjects(s.own_collaborations);
        if (Array.isArray(s.pending_requests)) setPendingRequests(s.pending_requests);
        if (Array.isArray(s.accepted_requests)) setAcceptedRequests(s.accepted_requests);
        if (Array.isArray(s.posted_requests)) setPostedRequests(s.posted_requests);
        if (Array.isArray(s.awarded_projects)) setCommunityProjects(s.awarded_projects);
        if (s.profile_details) setProfileDetails(s.profile_details);
      })
      .catch(() => {});
  }, [user.email]);

  const toggleLike = (id: string, list: string[], setter: (v: string[]) => void, stateKey: string) => {
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    setter(next);
    persistUserState({ [stateKey]: next });
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));
  };

  const generateAndOpenSchedule = async () => {
    if (aiBusy) return;
    setActiveAiTask("schedule");
    try {
      await persistUserState({ schedule_description: scheduleDescription });
      const res = await fetch("/api/ai/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topics: selectedTopics,
          hours: Number(scheduleHours) || 15,
          domains: user.domains.length ? user.domains : ["Web Development"],
          description: scheduleDescription,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.blocks)) {
        const nextSchedChecklist = data.blocks.map((b: { day: string; topic: string; hours: string }, i: number) => ({
          id: `sc-${i}-${Date.now()}`,
          text: b.topic,
          meta: `${b.day} · ${b.hours}`,
          done: false,
        }));
        setAiScheduleBlocks(data.blocks);
        setScheduleChecklist(nextSchedChecklist);
        await persistUserState({
          latest_schedule: data.blocks,
          schedule_checklist: nextSchedChecklist,
          schedule_description: scheduleDescription,
        });
      }
    } finally {
      setActiveAiTask(null);
      onNavigate("schedule");
    }
  };

  if (activeNav === "roadmap") {
    const activePath = roadmapPaths.find((p) => p.id === selectedPathId) || roadmapPaths[0];
    const handleGenerateAiRoadmap = async () => {
      if (aiBusy) return;
      setActiveAiTask("roadmap");
      try {
        await persistUserState({ roadmap_description: roadmapDescription });
        const res = await fetch("/api/ai/roadmap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domains: user.domains.length ? user.domains : ["Web Development"],
            description: roadmapDescription,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data.paths) && data.paths.length > 0) {
          setRoadmapPaths(data.paths);
          setSelectedPathId(data.paths[0].id);
          await persistUserState({ latest_roadmap: data.paths, roadmap_description: roadmapDescription });
        }
      } finally {
        setActiveAiTask(null);
      }
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Learning Roadmap</h1>
            <p className="text-sm text-on-surface-variant">
              Click any path to explore its modules and select topics across paths to build your schedule.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleGenerateAiRoadmap}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLabel("Generate AI Roadmap")}</span>
            </button>
            <span className="px-4 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
              Phase 1 of 4
            </span>
          </div>
        </header>

        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-on-surface">Roadmap Description / Learning Goals</span>
          <textarea
            rows={2}
            value={roadmapDescription}
            onChange={(e) => setRoadmapDescription(e.target.value)}
            onBlur={() => persistUserState({ roadmap_description: roadmapDescription })}
            placeholder="Describe your target role, current level, or focus areas before generating..."
            className="w-full px-4 py-2 rounded-[10px] border border-outline-variant text-sm"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roadmapPaths.map((p) => {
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

        <div className="border border-outline-variant bg-surface rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-on-surface">
            {selectedTopics.length} topics selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTopics([])}
              className="px-3 py-1.5 rounded-[10px] border border-outline-variant bg-surface-card text-[13px] text-on-surface-variant hover:text-on-surface"
            >
              Clear Selection
            </button>
            <button
              type="button"
              disabled={aiBusy}
              onClick={generateAndOpenSchedule}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] bg-primary text-white text-[13px] font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLabel("Generate AI Schedule")}</span>
            </button>
          </div>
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
    const blocks =
      aiScheduleBlocks ||
      (selectedTopics.length > 0 ? selectedTopics : ["React Components & State", "Python & ML Basics"]).map(
        (t, i) => ({
          day: ["Mon - Tue", "Wed - Thu", "Fri - Sat"][i % 3],
          topic: t,
          hours: `${Math.max(2, Math.round(Number(scheduleHours) / 3))} hrs`,
        })
      );

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Study Schedule Generator</h1>
            <p className="text-sm text-on-surface-variant">
              Build a weekly study plan from your selected roadmap topics ({selectedTopics.length} selected).
            </p>
          </div>
          <button
            type="button"
            disabled={aiBusy}
            onClick={generateAndOpenSchedule}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLabel("Generate AI Schedule")}</span>
          </button>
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
          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-medium text-on-surface">Schedule Description / Preferences</span>
            <input
              type="text"
              value={scheduleDescription}
              onChange={(e) => setScheduleDescription(e.target.value)}
              onBlur={() => persistUserState({ schedule_description: scheduleDescription })}
              placeholder="e.g., Evenings only, focus on mock interviews on weekends..."
              className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
            />
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {blocks.map((b, i) => (
            <article key={`${b.topic}-${i}`} className="border border-outline-variant rounded-[10px] p-4 bg-surface">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-primary font-medium">{b.day}</span>
                <span className="font-mono text-outline">{b.hours}</span>
              </div>
              <h3 className="font-display text-[15px] font-semibold text-on-surface">{b.topic}</h3>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeNav === "checklist") {
    const schedDone = scheduleChecklist.filter((c) => c.done).length;
    const customDone = checklist.filter((c) => c.done).length;
    const totalDone = schedDone + customDone;
    const totalCount = scheduleChecklist.length + checklist.length;

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Checklist</h1>
            <p className="text-sm text-on-surface-variant">
              Track your scheduled study topics alongside your custom placement milestones.
            </p>
          </div>
          <span className="px-4 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
            {totalDone} / {totalCount} Done
          </span>
        </header>

        {/* Schedule Checklist */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-on-surface">Schedule Checklist</h2>
            <span className="font-mono text-xs text-primary tabular-nums">
              {schedDone} / {scheduleChecklist.length}
            </span>
          </div>
          <div className="space-y-2">
            {scheduleChecklist.map((item) => (
              <label
                key={item.id}
                className="flex items-center justify-between p-4 rounded-[10px] border border-outline-variant hover:border-primary cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => {
                      const next = scheduleChecklist.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c));
                      setScheduleChecklist(next);
                      persistUserState({ schedule_checklist: next });
                    }}
                    className="rounded border-outline text-primary"
                  />
                  <span className="flex flex-col">
                    <span className="text-sm text-on-surface">{item.text}</span>
                    <span className="text-xs text-outline">{item.meta}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Custom Checklist */}
        <div className="pt-4 border-t border-outline-variant space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-on-surface">Custom Checklist</h2>
            <span className="font-mono text-xs text-outline tabular-nums">
              {customDone} / {checklist.length}
            </span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCheckItem.trim()) return;
              const next = [{ id: String(Date.now()), text: newCheckItem.trim(), done: false }, ...checklist];
              setChecklist(next);
              setNewCheckItem("");
              persistUserState({ custom_checklist: next });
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
                    onChange={() => {
                      const next = checklist.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c));
                      setChecklist(next);
                      persistUserState({ custom_checklist: next });
                    }}
                    className="rounded border-outline text-primary"
                  />
                  <span>{item.text}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const next = checklist.filter((c) => c.id !== item.id);
                    setChecklist(next);
                    persistUserState({ custom_checklist: next });
                  }}
                  className="text-outline hover:text-error"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (activeNav === "courses") {
    const baseCourses = aiCourses || [
      { title: "Full-Stack Web Development with React & Node", provider: "Coursera", domain: "Web Development · 6 Weeks", url: "https://www.coursera.org/learn/full-stack-react" },
      { title: "Machine Learning Specialization", provider: "DeepLearning.AI", domain: "Machine Learning · 8 Weeks", url: "https://www.coursera.org/specializations/machine-learning-introduction" },
    ];
    const displayedCourses = showLikedCourses
      ? likedCourseItems.length > 0
        ? likedCourseItems
        : baseCourses.filter((c) => likedCourses.includes(c.title))
      : baseCourses;
    const courses = displayedCourses.filter((c) => c.title.toLowerCase().includes(courseSearch.toLowerCase()));

    const handleToggleLikeCourse = (c: { title: string; provider: string; domain: string; url: string }) => {
      const exists = likedCourses.includes(c.title);
      const nextIds = exists ? likedCourses.filter((t) => t !== c.title) : [...likedCourses, c.title];
      const nextItems = exists
        ? likedCourseItems.filter((item) => item.title !== c.title)
        : [...likedCourseItems.filter((item) => item.title !== c.title), c];
      setLikedCourses(nextIds);
      setLikedCourseItems(nextItems);
      persistUserState({ liked_courses: nextIds, liked_course_items: nextItems });
    };

    const handleSearchCoursesOnly = async () => {
      if (aiBusy) return;
      setActiveAiTask("courses");
      try {
        const res = await fetch("/api/ai/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domains: user.domains.length ? user.domains : ["Web Development"],
            query: courseSearch,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data.courses)) {
          setAiCourses(data.courses);
          await persistUserState({ latest_courses: data.courses });
        }
      } finally {
        setActiveAiTask(null);
      }
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Online Courses</h1>
            <p className="text-sm text-on-surface-variant">
              Search courses from websites &amp; AI recommendations for: {user.domains.join(", ") || "Web Development"}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLikedCourses((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border text-xs font-semibold transition-colors ${
                showLikedCourses ? "bg-red-50 border-error text-error" : "border-outline-variant text-on-surface"
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={showLikedCourses ? "currentColor" : "none"} />
              <span>Liked Courses ({likedCourses.length})</span>
            </button>
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleSearchCoursesOnly}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLabel("Search Courses")}</span>
            </button>
          </div>
        </div>
        <input
          type="search"
          value={courseSearch}
          onChange={(e) => setCourseSearch(e.target.value)}
          placeholder="Search courses (e.g., React, Machine Learning)..."
          className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => {
            const liked = likedCourses.includes(c.title);
            return (
              <article key={c.title} className="border border-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-primary">{c.domain}</span>
                    <button
                      type="button"
                      aria-label="Like course"
                      onClick={() => handleToggleLikeCourse(c)}
                      className={`p-1 rounded ${liked ? "text-error" : "text-outline hover:text-error"}`}
                    >
                      <Heart className="w-4 h-4" fill={liked ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <h2 className="font-display text-[15px] font-semibold text-on-surface mt-1">{c.title}</h2>
                  <p className="text-[13px] text-on-surface-variant">{c.provider}</p>
                </div>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!appliedCourses.some((ac) => ac.title === c.title)) {
                      const next = [...appliedCourses, c];
                      setAppliedCourses(next);
                      persistUserState({ applied_courses: next });
                    }
                  }}
                  className="text-center px-4 py-2 rounded-[10px] bg-primary-soft text-primary text-[13px] font-medium hover:bg-primary hover:text-white transition-colors"
                >
                  {appliedCourses.some((ac) => ac.title === c.title) ? "Applied · Open Course" : "Apply / Open Course"}
                </a>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (activeNav === "openings") {
    const fallbackJobs =
      user.role === "veteran"
        ? [
            {
              id: "j1",
              title: "Senior Full Stack Engineer",
              company: "TechNova Labs",
              meta: "TechNova Labs · Bengaluru, IN · ₹18 LPA",
              domain: "Web Development",
              experience: "3+ yrs",
              url: "https://remotive.com/",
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
              url: "https://remotive.com/",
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
              url: "https://remotive.com/",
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
              url: "https://remotive.com/",
              reqProject: 15,
              reqCollab: 5,
              reqQuiz: 5,
            },
          ];
    const allJobs = webJobs.length > 0 ? webJobs : fallbackJobs;

    const handleSearchWebJobsOnly = async () => {
      if (aiBusy) return;
      setActiveAiTask("jobs");
      try {
        const res = await fetch("/api/ai/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domains: user.domains.length ? user.domains : ["Web Development"],
            role: user.role || "beginner",
            query: jobSearch,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data.jobs)) {
          const mapped = data.jobs.map((j: Record<string, string>) => ({
            id: j.id,
            title: j.title,
            company: j.company,
            meta: `${j.company} · ${j.location} · ${j.pay}`,
            domain: j.domain,
            experience: j.experience,
            url: j.url,
            reqProject: 0,
            reqCollab: 0,
            reqQuiz: 0,
          }));
          setWebJobs(mapped);
          await persistUserState({ latest_jobs: mapped });
        }
      } finally {
        setActiveAiTask(null);
      }
    };

    const sourceJobs = showLikedOpenings
      ? likedOpeningItems.length > 0
        ? likedOpeningItems
        : allJobs.filter((j) => likedOpenings.includes(j.id))
      : allJobs;

    const jobs = sourceJobs.filter((j) => {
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

    const handleToggleLikeOpening = (j: (typeof allJobs)[number]) => {
      const exists = likedOpenings.includes(j.id);
      const nextIds = exists ? likedOpenings.filter((id) => id !== j.id) : [...likedOpenings, j.id];
      const nextItems = exists
        ? likedOpeningItems.filter((item) => item.id !== j.id)
        : [...likedOpeningItems.filter((item) => item.id !== j.id), j];
      setLikedOpenings(nextIds);
      setLikedOpeningItems(nextItems);
      persistUserState({ liked_openings: nextIds, liked_opening_items: nextItems });
    };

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
      const nextApplied = appliedJobs.includes(activeJobApply.id)
        ? appliedJobs
        : [...appliedJobs, activeJobApply.id];
      setAppliedJobs(nextApplied);
      persistUserState({ applied_jobs: nextApplied });
      setActiveJobApply(null);
    };

    return (
      <section className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-[22px] font-bold text-on-surface">Job Openings Near You</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLikedOpenings((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border text-xs font-semibold transition-colors ${
                showLikedOpenings ? "bg-red-50 border-error text-error" : "border-outline-variant text-on-surface"
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={showLikedOpenings ? "currentColor" : "none"} />
              <span>Liked Openings ({likedOpenings.length})</span>
            </button>
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleSearchWebJobsOnly}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLabel("Search Jobs & Internships")}</span>
            </button>
          </div>
        </div>

        {/* Multi-criteria Filters */}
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
            {ALL_DOMAINS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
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
            const liked = likedOpenings.includes(j.id);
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
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Like opening"
                    onClick={() => handleToggleLikeOpening(j)}
                    className={`p-2 rounded-[10px] border border-outline-variant ${liked ? "text-error" : "text-outline hover:text-error"}`}
                  >
                    <Heart className="w-4 h-4" fill={liked ? "currentColor" : "none"} />
                  </button>
                  {j.url && (
                    <a
                      href={j.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] border border-outline-variant text-xs font-medium text-on-surface hover:border-primary"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openJobApplication(j)}
                    className={`px-5 py-2 rounded-[10px] text-[13px] font-medium ${
                      applied ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-container"
                    }`}
                  >
                    {applied ? "Applied (Edit)" : "Apply Now"}
                  </button>
                </div>
              </article>
            );
          })}
          {jobs.length === 0 && (
            <p className="text-sm text-on-surface-variant py-4 text-center">
              No job openings match your current filters.
            </p>
          )}
        </div>

        {/* Editable Profile-Autofilled Job Application Dialog */}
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
                  <button type="button" onClick={() => setActiveJobApply(null)} className="text-xs font-medium text-outline hover:text-on-surface">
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
                  <button type="button" onClick={() => setActiveJobApply(null)} className="px-4 py-2.5 rounded-[10px] border border-outline-variant text-sm font-semibold">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container">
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
          onSubmit={async (e) => {
            e.preventDefault();
            setProfileSaved(true);
            await persistUserState({ profile_details: profileDetails });
            try {
              const domRes = await fetch("/api/onboarding/domains", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: user.email, domains: profileDomains }),
              });
              if (domRes.ok) {
                const domData = await domRes.json();
                if (domData.user) onUpdateUser(domData.user);
              }
              await fetch("/api/rag/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  user_email: user.email,
                  full_name: profileDetails.fullName,
                  headline: profileDetails.headline,
                  portfolio: profileDetails.portfolio,
                  github: profileDetails.github,
                  linkedin: profileDetails.linkedin,
                  location: profileDetails.location,
                  role: user.role,
                  domains: profileDomains,
                }),
              });
            } catch {
              // Keep local save state even if offline
            }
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
          <div className="md:col-span-2 space-y-2 pt-1">
            <span className="text-[13px] font-medium text-on-surface block">
              Selected Domains ({profileDomains.length} selected — click to toggle)
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_DOMAINS.map((domain) => {
                const active = profileDomains.includes(domain);
                return (
                  <button
                    key={domain}
                    type="button"
                    onClick={() =>
                      setProfileDomains((prev) =>
                        prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-xs font-medium transition-colors ${
                      active
                        ? "bg-primary-soft border-primary text-primary"
                        : "bg-surface-card border-outline-variant text-on-surface-variant hover:bg-surface-low"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{domain}</span>
                  </button>
                );
              })}
            </div>
          </div>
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
              Search projects to collaborate on, manage pending/accepted requests, or post your own project.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingDialogOpen(true)}
              className="px-4 py-2 rounded-[10px] border border-primary bg-primary-soft text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors"
            >
              Pending Requests ({pendingRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setAcceptedDialogOpen(true)}
              className="px-4 py-2 rounded-[10px] border border-success bg-success-soft text-success text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Accepted Requests ({acceptedRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setCollabModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container"
            >
              <Plus className="w-4 h-4" /> Post Project
            </button>
          </div>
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

        {/* Pending Requests Dialog */}
        {pendingDialogOpen && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
            <div className="w-full max-w-lg bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-on-surface">Pending Contribution Requests</h2>
                <button type="button" onClick={() => setPendingDialogOpen(false)} className="text-xs text-outline hover:text-on-surface">
                  Close
                </button>
              </div>
              {pendingRequests.length === 0 ? (
                <p className="text-sm text-on-surface-variant py-4 text-center">No pending requests.</p>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {pendingRequests.map((req) => (
                    <div key={req.id} className="border border-outline-variant rounded-[10px] p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-on-surface">{req.contributor}</span>
                          <span className="text-xs text-primary font-medium">→ {req.project}</span>
                        </div>
                        <p className="text-xs text-on-surface-variant mt-1">{req.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextPending = pendingRequests.filter((r) => r.id !== req.id);
                          const nextAccepted = [req, ...acceptedRequests];
                          setPendingRequests(nextPending);
                          setAcceptedRequests(nextAccepted);
                          persistUserState({ pending_requests: nextPending, accepted_requests: nextAccepted });
                        }}
                        className="px-3 py-1.5 rounded-[10px] bg-primary text-white text-xs font-semibold shrink-0"
                      >
                        Accept
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Accepted Requests Dialog (Award up to 10 Collaboration Credits per domain) */}
        {acceptedDialogOpen && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
            <div className="w-full max-w-lg bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-on-surface">Accepted Requests — Award Credits</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAcceptedDialogOpen(false);
                    setAwardingAcceptedId(null);
                  }}
                  className="text-xs text-outline hover:text-on-surface"
                >
                  Close
                </button>
              </div>
              {acceptedRequests.length === 0 ? (
                <p className="text-sm text-on-surface-variant py-4 text-center">No accepted requests yet. Accept one from Pending Requests first.</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {acceptedRequests.map((req) => (
                    <div key={req.id} className="border border-outline-variant rounded-[10px] p-3 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-on-surface">{req.contributor}</span>
                            <span className="text-xs text-primary font-medium">→ {req.project}</span>
                          </div>
                          <p className="text-xs text-on-surface-variant mt-0.5">{req.message}</p>
                        </div>
                        {req.awarded > 0 ? (
                          <span className="px-2.5 py-1 rounded-full bg-success-soft text-success text-xs font-semibold shrink-0">
                            +{req.awarded} Collab Credits
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setAwardingAcceptedId(req.id);
                              setCollabAwardDomains(req.domains);
                              setCollabAwardAmount(10);
                            }}
                            className="px-3 py-1.5 rounded-[10px] bg-primary text-white text-xs font-semibold shrink-0"
                          >
                            Award Collaboration Credits
                          </button>
                        )}
                      </div>

                      {awardingAcceptedId === req.id && (
                        <div className="bg-surface p-3 rounded-[10px] border border-primary/40 space-y-2">
                          <span className="text-xs font-medium text-on-surface block">Select Domain(s):</span>
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_DOMAINS.map((dom) => {
                              const active = collabAwardDomains.includes(dom);
                              return (
                                <button
                                  key={dom}
                                  type="button"
                                  onClick={() =>
                                    setCollabAwardDomains((prev) =>
                                      prev.includes(dom) ? prev.filter((d) => d !== dom) : [...prev, dom]
                                    )
                                  }
                                  className={`px-2 py-1 rounded border text-[11px] ${
                                    active ? "bg-primary-soft border-primary text-primary font-medium" : "border-outline-variant text-on-surface-variant"
                                  }`}
                                >
                                  {dom}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={collabAwardAmount}
                              onChange={(e) => setCollabAwardAmount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
                              className="w-24 px-2 py-1 rounded border border-outline-variant text-xs font-mono"
                            />
                            <span className="text-xs text-outline">(Max 10)</span>
                            <button
                              type="button"
                              disabled={collabAwardDomains.length === 0}
                              onClick={async () => {
                                const pts = Math.min(10, Math.max(1, collabAwardAmount));
                                for (const dom of collabAwardDomains) {
                                  try {
                                    const res = await fetch("/api/credits/award", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        email: user.email,
                                        domain: dom,
                                        credit_type: "collaboration",
                                        amount: pts,
                                      }),
                                    });
                                    if (res.ok) {
                                      const data = await res.json();
                                      if (data.user) onUpdateUser(data.user);
                                    }
                                  } catch {
                                    // ignore offline
                                  }
                                }
                                const nextAccepted = acceptedRequests.map((r) =>
                                  r.id === req.id ? { ...r, awarded: pts } : r
                                );
                                setAcceptedRequests(nextAccepted);
                                setAwardingAcceptedId(null);
                                persistUserState({ accepted_requests: nextAccepted });
                              }}
                              className="ml-auto px-3 py-1 rounded bg-primary text-white text-xs font-semibold"
                            >
                              Confirm Award
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Search & Filter Collaboration Projects */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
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
            {ALL_DOMAINS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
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
          <button
            type="button"
            onClick={() => setShowLikedCollabs((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] border text-xs font-semibold transition-colors ${
              showLikedCollabs ? "bg-red-50 border-error text-error" : "border-outline-variant text-on-surface"
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={showLikedCollabs ? "currentColor" : "none"} />
            <span>Liked ({likedCollabs.length})</span>
          </button>
        </div>

        <div className="space-y-3">
          {(showLikedCollabs ? filteredCollab.filter((p) => likedCollabs.includes(p.id)) : filteredCollab).map((p) => {
            const liked = likedCollabs.includes(p.id);
            return (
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
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Like collaboration"
                    onClick={() => toggleLike(p.id, likedCollabs, setLikedCollabs, "liked_collaborations")}
                    className={`p-2 rounded-[10px] border border-outline-variant ${liked ? "text-error" : "text-outline hover:text-error"}`}
                  >
                    <Heart className="w-4 h-4" fill={liked ? "currentColor" : "none"} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openCollabApply({ id: p.id, name: p.name })}
                    className={`px-5 py-2 rounded-[10px] text-[13px] font-medium ${
                      p.applied ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-container"
                    }`}
                  >
                    {p.applied ? "Applied" : "Collaborate"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Collaboration Application Dialog */}
        {activeCollabApply && (
          <div role="dialog" aria-modal="true" aria-labelledby="collab-apply-dialog-title" className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
            <div className="w-full max-w-xl bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const nextCollabs = collabProjects.map((p) =>
                    p.id === activeCollabApply.id ? { ...p, applied: true } : p
                  );
                  const nextPosted = [
                    {
                      id: `pr-${Date.now()}`,
                      projectName: activeCollabApply.name,
                      fullName: collabAppForm.fullName,
                      email: collabAppForm.email,
                      note: collabAppForm.note,
                    },
                    ...postedRequests,
                  ];
                  setCollabProjects(nextCollabs);
                  setPostedRequests(nextPosted);
                  persistUserState({ own_collaborations: nextCollabs, posted_requests: nextPosted });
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
                  <button type="button" onClick={() => setActiveCollabApply(null)} className="px-4 py-2 rounded-[10px] border border-outline-variant text-sm font-semibold">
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
                  const nextCollabs = [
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
                      ownerEmail: user.email,
                    },
                    ...collabProjects,
                  ];
                  setCollabProjects(nextCollabs);
                  persistUserState({ own_collaborations: nextCollabs });
                  setNewCollab({ name: "", domain: "Web Development", requirements: "", desc: "", github: "", experience: "Intern / 0-1 yrs" });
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
                  {ALL_DOMAINS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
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
                  <button type="button" onClick={() => setCollabModalOpen(false)} className="py-2.5 rounded-[10px] border border-outline-variant text-sm font-semibold">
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
    const domainList = ALL_DOMAINS;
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
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Credit Type</th>
                {domainList.map((domain) => (
                  <th key={domain} className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-on-surface">{domain}</th>
                ))}
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-primary">Total</th>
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
                      <td key={domain} className="py-3 px-4 font-mono tabular-nums text-on-surface-variant">{getCellValue(domain, row.key)}</td>
                    ))}
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums text-primary">{displayTotal}</td>
                  </tr>
                );
              })}
              <tr className="bg-primary-soft/40 font-semibold">
                <td className="py-3 px-4 text-on-surface">Total</td>
                {domainList.map((domain) => {
                  const colSum = creditRows.reduce((acc, r) => acc + getCellValue(domain, r.key), 0);
                  return (
                    <td key={domain} className="py-3 px-4 font-mono tabular-nums text-on-surface">{colSum}</td>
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
    const difficultyCredits = { easy: 5, moderate: 10, hard: 20 }[quizDifficulty];

    const fetchQuizQuestion = async (topicOverride?: string) => {
      if (aiBusy) return;
      const targetTopic = topicOverride || quizTopic;
      setQuizTopic(targetTopic);
      setQuizFeedback(null);
      setQuizAnswered(false);
      setActiveAiTask("quiz");
      try {
        const res = await fetch("/api/ai/quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domain: quizDomain,
            language: quizLanguage,
            topic: targetTopic,
            difficulty: quizDifficulty,
          }),
        });
        const data = await res.json();
        setQuizQuestion(data);
        await persistUserState({ latest_quiz: data });
      } finally {
        setActiveAiTask(null);
      }
    };

    const handleQuizAnswer = async (idx: number) => {
      if (!quizQuestion || quizAnswered) return;
      setQuizAnswered(true);
      const isCorrect = idx === quizQuestion.correct_index;
      const pts = isCorrect ? quizQuestion.credits || difficultyCredits : 0;
      const nextCompleted = [
        {
          question: quizQuestion.question,
          domain: quizDomain,
          topic: quizTopic,
          difficulty: quizQuestion.difficulty || quizDifficulty,
          correct: isCorrect,
          credits_earned: pts,
        },
        ...completedQuestions,
      ];
      setCompletedQuestions(nextCompleted);
      persistUserState({ completed_questions: nextCompleted });

      if (isCorrect) {
        setQuizFeedback(`Correct! +${pts} Quiz Credits awarded for ${quizDomain}. (${quizQuestion.explanation})`);
        try {
          const res = await fetch("/api/credits/award", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: user.email,
              domain: quizDomain,
              credit_type: "quiz",
              amount: pts,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.user) onUpdateUser(data.user);
          }
        } catch {
          // ignore offline
        }
      } else {
        setQuizFeedback(`Not quite. ${quizQuestion.explanation}`);
      }
    };

    return (
      <section className="flex flex-col gap-5">
        <div className="bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[22px] font-bold text-on-surface">Skill Assessment</h1>
            <p className="text-sm text-on-surface-variant">
              Select domain, topic &amp; difficulty (Easy: +5, Moderate: +10, Hard: +20 credits)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Quiz Domain"
              value={quizDomain}
              onChange={(e) => setQuizDomain(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
            >
              {ALL_DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              aria-label="Quiz Language"
              value={quizLanguage}
              onChange={(e) => setQuizLanguage(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-outline-variant text-sm bg-surface-card"
            >
              <option value="Python">Python</option>
              <option value="JavaScript">JavaScript</option>
              <option value="Java">Java</option>
            </select>
            <select
              aria-label="Quiz Difficulty"
              value={quizDifficulty}
              onChange={(e) => setQuizDifficulty(e.target.value as "easy" | "moderate" | "hard")}
              className="px-3 py-2 rounded-[10px] border border-primary text-sm font-medium bg-primary-soft text-primary"
            >
              <option value="easy">Easy (+5 Credits)</option>
              <option value="moderate">Moderate (+10 Credits)</option>
              <option value="hard">Hard (+20 Credits)</option>
            </select>
            <button
              type="button"
              onClick={() => setShowLikedQuestions((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border text-xs font-semibold transition-colors ${
                showLikedQuestions ? "bg-red-50 border-error text-error" : "border-outline-variant text-on-surface"
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={showLikedQuestions ? "currentColor" : "none"} />
              <span>Liked Questions ({likedQuestions.length})</span>
            </button>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => fetchQuizQuestion()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLabel("Generate Question")}</span>
            </button>
          </div>
        </div>
        {showLikedQuestions && (
          <div className="bg-surface-card border border-outline-variant rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-on-surface">
              Liked Questions ({likedQuestions.length})
            </h2>
            {likedQuestionItems.length === 0 && likedQuestions.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No liked questions yet.</p>
            ) : (
              <div className="space-y-3">
                {(likedQuestionItems.length > 0
                  ? likedQuestionItems
                  : likedQuestions.map((q) => ({ question: q, options: [], correct_index: 0, explanation: "", credits: 0, difficulty: "" }))
                ).map((lq, i) => (
                  <div key={i} className="border border-outline-variant rounded-[10px] p-3 space-y-1">
                    <p className="text-sm font-medium text-on-surface">{lq.question}</p>
                    {lq.explanation && <p className="text-xs text-on-surface-variant">{lq.explanation}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {["Basic Coding", "DSA", "Problem Solving"].map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setQuizTopic(topic)}
              className={`border rounded-2xl p-6 shadow-card font-display text-[15px] font-semibold transition-colors ${
                quizTopic === topic
                  ? "bg-primary-soft/50 border-primary text-primary"
                  : "bg-surface-card border-outline-variant text-on-surface hover:border-primary"
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
        {quizQuestion && (
          <div className="bg-surface-card border border-primary rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-on-surface">
                {quizTopic} · {quizDomain}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Like question"
                  onClick={() => {
                    const exists = likedQuestions.includes(quizQuestion.question);
                    const nextIds = exists
                      ? likedQuestions.filter((q) => q !== quizQuestion.question)
                      : [...likedQuestions, quizQuestion.question];
                    const nextItems = exists
                      ? likedQuestionItems.filter((item) => item.question !== quizQuestion.question)
                      : [...likedQuestionItems.filter((item) => item.question !== quizQuestion.question), quizQuestion];
                    setLikedQuestions(nextIds);
                    setLikedQuestionItems(nextItems);
                    persistUserState({ liked_questions: nextIds, liked_question_items: nextItems });
                  }}
                  className={`p-1.5 rounded-[10px] border border-outline-variant ${
                    likedQuestions.includes(quizQuestion.question) ? "text-error" : "text-outline hover:text-error"
                  }`}
                >
                  <Heart className="w-4 h-4" fill={likedQuestions.includes(quizQuestion.question) ? "currentColor" : "none"} />
                </button>
                <span className="px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold capitalize">
                  {quizQuestion.difficulty} (+{quizQuestion.credits} Credits)
                </span>
              </div>
            </div>
            <p className="text-sm text-on-surface">{quizQuestion.question}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quizQuestion.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={quizAnswered}
                  onClick={() => handleQuizAnswer(idx)}
                  className="text-left px-4 py-2.5 rounded-[10px] border border-outline-variant hover:border-primary text-sm disabled:opacity-70"
                >
                  {opt}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              {quizFeedback ? (
                <p className={`text-sm font-medium ${quizFeedback.startsWith("Correct") ? "text-success" : "text-error"}`}>
                  {quizFeedback}
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => fetchQuizQuestion()}
                className="px-4 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60 shrink-0"
              >
                {aiLabel("Next Question")}
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-on-surface">Community Projects</h1>
          <p className="text-sm text-on-surface-variant">
            Explore projects built by peers and award domain-specific Project Credits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLikedProjects((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-[10px] border text-xs font-semibold transition-colors ${
              showLikedProjects ? "bg-red-50 border-error text-error" : "border-outline-variant text-on-surface"
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={showLikedProjects ? "currentColor" : "none"} />
            <span>Liked Projects ({likedProjects.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setCommunityModal(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:bg-primary-container"
          >
            <Plus className="w-4 h-4" /> Create Project
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(showLikedProjects ? communityProjects.filter((p) => likedProjects.includes(p.id)) : communityProjects).map((p) => {
          const liked = likedProjects.includes(p.id);
          return (
            <article key={p.id} className="bg-surface-card border border-outline-variant rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-outline">By {p.author}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Like project"
                      onClick={() => toggleLike(p.id, likedProjects, setLikedProjects, "liked_projects")}
                      className={`p-1 rounded ${liked ? "text-error" : "text-outline hover:text-error"}`}
                    >
                      <Heart className="w-4 h-4" fill={liked ? "currentColor" : "none"} />
                    </button>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-mono font-medium">
                      {p.projectCredits} Project Credits
                    </span>
                  </div>
                </div>
                <h2 className="font-display text-lg font-bold text-on-surface">{p.name}</h2>
                <div className="flex flex-wrap gap-1.5">
                  {p.domains.map((d) => (
                    <span key={d} className="px-2 py-0.5 rounded-full bg-surface-low text-on-surface-variant text-[11px] font-medium">
                      {d}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-on-surface-variant">{p.desc}</p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant">
                <a href={p.github} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">
                  View on GitHub
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setAwardProjectTarget({ id: p.id, name: p.name, domains: p.domains });
                    setAwardProjectDomains(p.domains);
                    setAwardProjectAmount(10);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-primary-soft text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors"
                >
                  <Award className="w-3.5 h-3.5" /> Award Project Credits
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {awardProjectTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
            <h2 className="font-display text-lg font-bold text-on-surface">
              Award Project Credits — {awardProjectTarget.name}
            </h2>
            <div className="space-y-2">
              <span className="text-xs font-medium text-on-surface block">Select Domain(s):</span>
              <div className="flex flex-wrap gap-2">
                {ALL_DOMAINS.map((dom) => {
                  const active = awardProjectDomains.includes(dom);
                  return (
                    <button
                      key={dom}
                      type="button"
                      onClick={() =>
                        setAwardProjectDomains((prev) =>
                          prev.includes(dom) ? prev.filter((d) => d !== dom) : [...prev, dom]
                        )
                      }
                      className={`px-2.5 py-1 rounded-[10px] border text-xs ${
                        active ? "bg-primary-soft border-primary text-primary font-medium" : "border-outline-variant text-on-surface-variant"
                      }`}
                    >
                      {dom}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-on-surface block mb-1">Project Credits to Award:</span>
              <input
                type="number"
                min={1}
                max={50}
                value={awardProjectAmount}
                onChange={(e) => setAwardProjectAmount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-[10px] border border-outline-variant text-sm font-mono"
              />
            </label>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button type="button" onClick={() => setAwardProjectTarget(null)} className="py-2 rounded-[10px] border border-outline-variant text-sm font-semibold">
                Cancel
              </button>
              <button
                type="button"
                disabled={awardProjectDomains.length === 0}
                onClick={async () => {
                  for (const dom of awardProjectDomains) {
                    try {
                      const res = await fetch("/api/credits/award", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          email: user.email,
                          domain: dom,
                          credit_type: "project",
                          amount: awardProjectAmount,
                        }),
                      });
                      if (res.ok) {
                        const data = await res.json();
                        if (data.user) onUpdateUser(data.user);
                      }
                    } catch {
                      // ignore offline
                    }
                  }
                  const nextProjects = communityProjects.map((cp) =>
                    cp.id === awardProjectTarget.id
                      ? { ...cp, projectCredits: cp.projectCredits + awardProjectAmount }
                      : cp
                  );
                  setCommunityProjects(nextProjects);
                  persistUserState({ awarded_projects: nextProjects });
                  setAwardProjectTarget(null);
                }}
                className="py-2 rounded-[10px] bg-primary text-white text-sm font-semibold disabled:opacity-50"
              >
                Award Credits
              </button>
            </div>
          </div>
        </div>
      )}

      {communityModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-2xl p-6 shadow-xl space-y-4">
            <h2 className="font-display text-[22px] font-bold text-on-surface">Share Your Project</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const newProj = {
                  id: `cp-${Date.now()}`,
                  name: commForm.name,
                  author: user.full_name,
                  domains: commForm.domains,
                  desc: commForm.desc,
                  github: commForm.github,
                  projectCredits: 0,
                };
                const nextProjects = [newProj, ...communityProjects];
                const nextOwnProjects = [
                  newProj,
                  ...((stateRef.current.own_projects as typeof communityProjects) || []),
                ];
                setCommunityProjects(nextProjects);
                persistUserState({ awarded_projects: nextProjects, own_projects: nextOwnProjects });
                setCommForm({ name: "", desc: "", github: "", domains: ["Web Development"] });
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
              <div className="space-y-1">
                <span className="text-xs font-medium text-on-surface block">Project Domain(s):</span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_DOMAINS.map((dom) => {
                    const active = commForm.domains.includes(dom);
                    return (
                      <button
                        key={dom}
                        type="button"
                        onClick={() =>
                          setCommForm((prev) => ({
                            ...prev,
                            domains: prev.domains.includes(dom)
                              ? prev.domains.filter((d) => d !== dom)
                              : [...prev.domains, dom],
                          }))
                        }
                        className={`px-2 py-1 rounded border text-[11px] ${
                          active ? "bg-primary-soft border-primary text-primary font-medium" : "border-outline-variant text-on-surface-variant"
                        }`}
                      >
                        {dom}
                      </button>
                    );
                  })}
                </div>
              </div>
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
