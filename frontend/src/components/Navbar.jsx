import { NavLink } from "react-router-dom";
import { Gamepad2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const link = ({ isActive }) =>
  `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? "bg-chip text-ink" : "text-muted hover:text-ink"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 bg-page/90 backdrop-blur border-b border-line">
      <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center gap-6">
        <div className="flex items-center gap-2 font-bold text-lg">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-2">
            <Gamepad2 size={18} />
          </span>
          
        
        
          GameVault
        </div>
        <nav className="flex gap-1">
          <NavLink to="/" end className={link}>Library</NavLink>
          <NavLink to="/dashboard" className={link}>Dashboard</NavLink>
          <NavLink to="/games" className={link}>Games</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted">
          <span>{user?.username}</span>
          <button onClick={logout} title="Log out" className="p-2 rounded-lg hover:bg-chip hover:text-ink">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}