export type UserRole = "beginner" | "veteran";

export interface DomainCreditBreakdown {
  quiz: number;
  collaboration: number;
  project: number;
}

export interface UserProfile {
  email: string;
  full_name: string;
  role: UserRole | null;
  domains: string[];
  credits: number;
  project_credits: number;
  collaboration_credits: number;
  quiz_credits: number;
  domain_credits?: Record<string, DomainCreditBreakdown>;
  user_state?: Record<string, unknown>;
}

export type AppScreen = "login" | "signup" | "role" | "domains" | "dashboard";
