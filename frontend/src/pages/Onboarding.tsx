import React, { useState } from "react";
import { BookOpen, Award, Check, ArrowRight } from "lucide-react";
import { UserProfile, UserRole } from "../types";

const AVAILABLE_DOMAINS = [
  "Web Development",
  "Machine Learning",
  "Data Science",
  "Cloud & DevOps",
  "Cybersecurity",
  "Mobile Development",
  "UI/UX Design",
  "Embedded Systems",
];

interface RoleSelectionProps {
  user: UserProfile;
  onComplete: (user: UserProfile) => void;
}

export const RoleSelection: React.FC<RoleSelectionProps> = ({ user, onComplete }) => {
  const [selected, setSelected] = useState<UserRole | null>(user.role);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, role: selected }),
      });
      const data = await res.json();
      onComplete(data.user);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <span className="font-display font-bold text-lg text-primary">PlacementPro</span>
          <h1 className="font-display text-4xl font-bold text-on-surface mt-2">Tell us about yourself</h1>
          <p className="text-base text-on-surface-variant mt-2">
            Choose your track so we can tailor your navigation, roadmap, and opportunities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => setSelected("beginner")}
            className={`text-left bg-surface-card rounded-2xl p-6 border transition-all duration-150 shadow-card ${
              selected === "beginner" ? "border-primary ring-2 ring-primary/20" : "border-outline-variant hover:border-primary"
            }`}
          >
            <div className="w-10 h-10 rounded-[10px] bg-primary-soft text-primary flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-on-surface">Beginner</h3>
            <p className="text-sm text-on-surface-variant mt-1">
              I&apos;m just starting my tech journey and need guidance.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelected("veteran")}
            className={`text-left bg-surface-card rounded-2xl p-6 border transition-all duration-150 shadow-card ${
              selected === "veteran" ? "border-primary ring-2 ring-primary/20" : "border-outline-variant hover:border-primary"
            }`}
          >
            <div className="w-10 h-10 rounded-[10px] bg-success-soft text-success flex items-center justify-center mb-4">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-on-surface">Veteran</h3>
            <p className="text-sm text-on-surface-variant mt-1">
              I have experience and want to advance or mentor.
            </p>
          </button>
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            disabled={!selected || loading}
            onClick={handleContinue}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-[10px] bg-primary text-white font-semibold text-sm hover:bg-primary-container transition-colors disabled:bg-outline-variant disabled:text-outline disabled:cursor-not-allowed"
          >
            <span>{loading ? "Saving..." : "Continue"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface DomainSelectionProps {
  user: UserProfile;
  onComplete: (user: UserProfile) => void;
}

export const DomainSelection: React.FC<DomainSelectionProps> = ({ user, onComplete }) => {
  const [domains, setDomains] = useState<string[]>(user.domains || []);
  const [loading, setLoading] = useState(false);

  const toggleDomain = (d: string) => {
    setDomains((prev) => (prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d]));
  };

  const handleContinue = async () => {
    if (domains.length === 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, domains }),
      });
      const data = await res.json();
      onComplete(data.user);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-surface-card border border-outline-variant rounded-2xl p-8 shadow-card">
        <span className="font-display font-bold text-lg text-primary">PlacementPro</span>
        <h1 className="font-display text-[28px] font-bold text-on-surface mt-2">
          Select your interested domains
        </h1>
        <p className="text-sm text-on-surface-variant mt-1 mb-6">
          Pick one or more domains to personalize your dashboard, roadmaps, and job matches.
        </p>

        <div className="flex flex-wrap gap-3">
          {AVAILABLE_DOMAINS.map((domain) => {
            const active = domains.includes(domain);
            return (
              <button
                key={domain}
                type="button"
                onClick={() => toggleDomain(domain)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border text-sm font-medium transition-colors duration-150 ${
                  active
                    ? "bg-primary-soft border-primary text-primary"
                    : "bg-surface-card border-outline-variant text-on-surface hover:bg-surface-low"
                }`}
              >
                {active && <Check className="w-4 h-4" />}
                <span>{domain}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            disabled={domains.length === 0 || loading}
            onClick={handleContinue}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-primary text-white font-semibold text-sm hover:bg-primary-container transition-colors disabled:bg-outline-variant disabled:text-outline disabled:cursor-not-allowed"
          >
            <span>{loading ? "Saving..." : "Go to Dashboard"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
