export type UserRole = "beginner" | "veteran";

export interface UserProfile {
  email: string;
  full_name: string;
  role: UserRole | null;
  domains: string[];
  credits: number;
  project_credits: number;
  quiz_credits: number;
}

export type AppScreen = "login" | "signup" | "role" | "domains" | "dashboard";
