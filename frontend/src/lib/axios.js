import axios from "axios";

const normalizeApiUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") return "/api";
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "/api";
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

const baseURL = normalizeApiUrl(import.meta.env.VITE_API_URL);

if (import.meta.env.DEV) {
  console.log("API URL:", baseURL);
}

let getAuthToken = null;

export const setAuthTokenGetter = (fn) => {
  getAuthToken = typeof fn === "function" ? fn : null;
};

const axiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  async (config) => {
    const token = getAuthToken
      ? await getAuthToken()
      : await window.Clerk?.session?.getToken();

    if (typeof token === "string" && token.trim().length > 0) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (import.meta.env.DEV) {
      console.log(`Making ${config.method} request to: ${config.baseURL}${config.url}`);
    }
    return config;
  },
  (error) => {
    if (import.meta.env.DEV) {
      console.error("Request error:", error);
    }
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`Response from ${response.config.url}:`, response.status);
    }
    return response;
  },
  (error) => {
    if (import.meta.env.DEV) {
      console.error("Response error:", {
        message: error.message,
        url: error.config?.url,
        status: error.response?.status,
        data: error.response?.data,
      });
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
