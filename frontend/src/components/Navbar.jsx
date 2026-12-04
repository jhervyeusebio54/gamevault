import { NavLink } from "react-router-dom";
import { Gamepad2, LogOut, Library, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/", label: "Library", icon: Library, end: true },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/games", label: "Games", icon: Gamepad2 },
];

const topLink = ({ isActive }) =>
  `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? "bg-chip text-ink" : "text-muted hover:text-ink"
  }`;

const tabLink = ({ isActive }) =>
  `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
    isActive ? "text-accent" : "text-muted"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="sticky top-0 z-30 bg-page/90 backdrop-blur border-b border-line">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-4 h-14 flex items-center gap-3 md:gap-6">
          <div className="flex items-center gap-2 font-bold text-lg">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-linear-to-br from-accent to-accent-2">
              <Gamepad2 size={18} />
            </span>
            GameVault
          </div>

          {/* Desktop links */}
          <nav className="hidden md:flex gap-1">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={topLink}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3 text-sm text-muted min-w-0">
            <span className="truncate max-w-[40vw] sm:max-w-none">{user?.username}</span>
            <button onClick={logout} title="Log out" className="p-2 rounded-lg hover:bg-chip hover:text-ink shrink-0">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Phone tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-3 bg-page/95 backdrop-blur border-t border-line">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabLink}>
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}