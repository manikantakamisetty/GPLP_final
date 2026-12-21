import { useState } from "react";
import { AppScreen, UserProfile } from "./types";
import { Auth } from "./pages/Auth";
import { RoleSelection, DomainSelection } from "./pages/Onboarding";
import { AppShell } from "./components/AppShell";
import { Dashboard } from "./pages/Dashboard";

export function App() {
  const [screen, setScreen] = useState<AppScreen>("login");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeNav, setActiveNav] = useState<string>("roadmap");

  const handleAuthSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    if (!loggedInUser.role) {
      setScreen("role");
    } else if (!loggedInUser.domains || loggedInUser.domains.length === 0) {
      setScreen("domains");
    } else {
      setActiveNav(loggedInUser.role === "veteran" ? "openings" : "roadmap");
      setScreen("dashboard");
    }
  };

  const handleRoleComplete = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    setScreen("domains");
  };

  const handleDomainsComplete = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    setActiveNav(updatedUser.role === "veteran" ? "openings" : "roadmap");
    setScreen("dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    setScreen("login");
  };

  if (screen === "login" || screen === "signup") {
    return (
      <Auth
        mode={screen}
        onSwitchMode={(m) => setScreen(m)}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  if (screen === "role" && user) {
    return <RoleSelection user={user} onComplete={handleRoleComplete} />;
  }

  if (screen === "domains" && user) {
    return <DomainSelection user={user} onComplete={handleDomainsComplete} />;
  }

  if (screen === "dashboard" && user) {
    return (
      <AppShell
        user={user}
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        onLogout={handleLogout}
      >
        <Dashboard user={user} activeNav={activeNav} onUpdateUser={setUser} onNavigate={setActiveNav} />
      </AppShell>
    );
  }

  return null;
}

export default App;
