import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("gv_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes("/auth/")) {
      localStorage.removeItem("gv_token");
      localStorage.removeItem("gv_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (d) => api.post("/auth/login", d),
  register: (d) => api.post("/auth/register", d),
};

export const gamesApi = {
  list: () => api.get("/games"),
  stats: () => api.get("/games/stats"),
  create: (d) => api.post("/games", d),
  update: (id, d) => api.put(`/games/${id}`, d),
  remove: (id) => api.delete(`/games/${id}`),
};

export default api;