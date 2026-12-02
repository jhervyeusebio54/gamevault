import { createContext, useContext, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gv_user")); } catch { return null; }
  });

  const save = ({ token, user }) => {
    localStorage.setItem("gv_token", token);
    localStorage.setItem("gv_user", JSON.stringify(user));
    setUser(user);
  };

  const login = async (form) => save((await authApi.login(form)).data);
  const register = async (form) => save((await authApi.register(form)).data);
  const logout = () => {
    localStorage.removeItem("gv_token");
    localStorage.removeItem("gv_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}