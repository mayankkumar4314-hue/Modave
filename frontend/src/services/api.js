import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.PROD ? "https://modave.onrender.com" : "")
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const TOKEN_KEY = "modave_access_token";
// Catalogue prices are stored in USD; show their INR equivalent in the UI.
export const USD_TO_INR_RATE = 92.5;

export function resolveMediaUrl(path) {
  if (!path || /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(path) || path.startsWith("data:")) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));
      if (hadToken && !error.config?.url?.includes("/api/auth/login")) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event("modave:auth-expired"));
      }
    }
    return Promise.reject(error);
  }
);

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num * USD_TO_INR_RATE);
}

export function extractApiError(err, fallback = "Something went wrong. Please try again.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || String(d)).join(" ");
  }
  return err?.message || fallback;
}

export default api;
