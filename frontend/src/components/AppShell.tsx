import React, { useState } from "react";
import {
  Map,
  Calendar,
  CheckSquare,
  GraduationCap,
  Briefcase,
  MessageSquare,
  Trophy,
  Users,
  LogOut,
  Bot,
  Send,
  X,
  User,
} from "lucide-react";
import { UserProfile } from "../types";

export const BEGINNER_NAV = [
  { id: "roadmap", label: "Roadmap", icon: Map },
  { id: "schedule", label: "Schedule", icon: Calendar },
  { id: "checklist", label: "Checklist", icon: CheckSquare },
  { id: "courses", label: "Courses", icon: GraduationCap },
  { id: "openings", label: "Openings", icon: Briefcase },
  { id: "contribution", label: "Contribution", icon: MessageSquare },
  { id: "quiz", label: "Quiz", icon: Trophy },
  { id: "community", label: "Community", icon: Users },
];

export const VETERAN_NAV = [
  { id: "openings", label: "Openings", icon: Briefcase },
  { id: "collaboration", label: "Collaboration", icon: MessageSquare },
  { id: "quiz", label: "Quiz", icon: Trophy },
  { id: "community", label: "Community", icon: Users },
];

interface AppShellProps {
  user: UserProfile;
  activeNav: string;
  onSelectNav: (nav: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeNav,
  onSelectNav,
  onLogout,
  children,
}) => {
  const navItems = user.role === "veteran" ? VETERAN_NAV : BEGINNER_NAV;
  const [creditDomain, setCreditDomain] = useState<string>("all");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [ragQuery, setRagQuery] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "bot"; text: string }>>([]);
  const [ragLoading, setRagLoading] = useState(false);

  const handleAskRag = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = ragQuery.trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setRagQuery("");
    setRagLoading(true);
    try {
      const res = await fetch("/api/rag/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          role: user.role,
          domains: user.domains,
          user_email: user.email,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "bot", text: data.answer }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Unable to reach the RAG backend. Make sure FastAPI is running on port 8000." },
      ]);
    } finally {
      setRagLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-surface">
      {/* Persistent Left Sidebar (240px) */}
      <aside className="min-h-screen w-60 shrink-0 bg-surface-card border-r border-outline-variant flex flex-col justify-between p-4">
        <div className="flex flex-col gap-6">
          <div className="px-2 pt-1 flex flex-col gap-4">
            <span className="font-display font-bold text-lg text-primary tracking-tight">PlacementPro</span>
            <button
              type="button"
              onClick={() => onSelectNav("profile")}
              title="Edit Profile Details"
              className={`w-full text-left flex items-center gap-2 p-2 rounded-[10px] transition-colors duration-150 ${activeNav === "profile" ? "bg-primary-soft ring-1 ring-primary/30" : "hover:bg-surface-low"
                }`}
            >
              <div className="w-9 h-9 rounded-full bg-surface-low text-outline flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex flex-col">
                <span className="text-[13px] font-medium text-on-surface truncate">{user.full_name}</span>
                <span className="text-xs text-outline capitalize">{user.role || "beginner"} </span>
              </div>
            </button>
          </div>

          <nav aria-label="Dashboard Navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`w-full text-left flex items-center gap-2.5 px-4 py-2.5 rounded-[10px] transition-colors duration-150 ${active
                      ? "bg-primary-soft text-primary font-semibold text-sm"
                      : "text-on-surface-variant hover:bg-surface-low text-[13px] font-medium"
                    }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-outline-variant flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onSelectNav("credits")}
            className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-[10px] text-sm font-medium transition-colors duration-150 ${activeNav === "credits"
                ? "bg-primary-soft text-primary font-semibold"
                : "text-on-surface-variant hover:bg-surface-low"
              }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Credits</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2 rounded-[10px] text-error hover:bg-red-50 font-semibold text-sm transition-colors duration-150"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 bg-surface-card border-b border-outline-variant px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm truncate">
            <span className="text-outline">Domains:</span>
            <span className="font-semibold text-on-surface">
              {user.domains.length > 0 ? user.domains.join(", ") : "Web Development, Machine Learning"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter credits by domain"
              value={creditDomain}
              onChange={(e) => setCreditDomain(e.target.value)}
              className="px-2.5 py-1 rounded-full bg-surface-low border border-outline-variant text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">All Domains</option>
              {[
                "Web Development",
                "Machine Learning",
                "Data Science",
                "Cloud & DevOps",
                "Cybersecurity",
                "Mobile Development",
                "UI/UX Design",
                "Embedded Systems",
              ].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {(() => {
              const domainStats = creditDomain !== "all" ? user.domain_credits?.[creditDomain] : null;
              const quizVal = domainStats ? domainStats.quiz : user.quiz_credits ?? 0;
              const collabVal = domainStats ? domainStats.collaboration : user.collaboration_credits ?? 0;
              const projectVal = domainStats ? domainStats.project : user.project_credits ?? 0;
              return (
                <>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Quiz: {quizVal}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-soft text-success text-xs font-medium tabular-nums">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Collaboration: {collabVal}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-medium tabular-nums">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Project: {projectVal}</span>
                  </div>
                </>
              );
            })()}
          </div>
        </header>

        <main className="flex-1 p-8 flex flex-col gap-6 max-w-5xl">{children}</main>
      </div>

      {/* Docked Right-Edge AI Career Assistant Button */}
      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        aria-label="Open AI Career Assistant"
        className="fixed right-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-l-[10px] bg-primary text-white shadow-md flex items-center justify-center hover:bg-primary-container transition-colors z-40"
      >
        <Bot className="w-6 h-6" />
      </button>

      {/* AI Career Assistant Slide-Over Drawer */}
      {assistantOpen && (
        <aside
          aria-label="AI Career Assistant"
          className="fixed right-0 top-0 bottom-0 z-50 w-80 sm:w-96 bg-surface-card border-l border-outline-variant shadow-xl flex flex-col"
        >
          <header className="bg-primary text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <h2 className="font-display text-[15px] font-semibold">AI Career Assistant</h2>
            </div>
            <button
              type="button"
              onClick={() => setAssistantOpen(false)}
              aria-label="Close AI Career Assistant"
              className="text-white hover:opacity-80"
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
            <div className="bg-surface-low text-on-surface rounded-lg p-4 text-[13px] space-y-2">
              <p>
                Hello! Welcome to PlacementPro AI. I&apos;m your career assistant, ready to help you land your
                dream job, master new skills, or make the most of our platform.
              </p>
              <p>
                <strong>Explore Career Paths:</strong> Tell me your interests, and I can suggest roles and the
                skills you need.
              </p>
              <p>
                <strong>Resume &amp; Interview Tips:</strong> Get advice on how to stand out to recruiters.
              </p>
            </div>

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg px-4 py-2.5 text-[13px] max-w-xs whitespace-pre-wrap ${m.role === "user"
                    ? "self-end bg-primary text-white"
                    : "self-start bg-surface-low text-on-surface"
                  }`}
              >
                {m.text}
              </div>
            ))}
            {ragLoading && (
              <div className="self-start bg-surface-low text-outline rounded-lg px-4 py-2 text-[13px]">
                Thinking...
              </div>
            )}
          </div>

          <form onSubmit={handleAskRag} className="p-4 border-t border-outline-variant flex items-center gap-2">
            <input
              type="text"
              value={ragQuery}
              onChange={(e) => setRagQuery(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 px-4 py-2 rounded-[10px] bg-surface-card border border-outline-variant text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={ragLoading}
              aria-label="Send message"
              className="w-10 h-10 rounded-[10px] bg-primary text-white flex items-center justify-center hover:bg-primary-container shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
};
