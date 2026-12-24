import axios from "axios";

export const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

const api = axios.create({
  baseURL: apiUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && !["/auth/login", "/auth/register"].includes(originalRequest.url)) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem("refresh_token");

      if (refreshToken) {
        try {
          const response = await axios.post(`${api.defaults.baseURL}/auth/refresh`, {
            refresh_token: refreshToken,
          }, { timeout: 10000 });

          if (localStorage.getItem("refresh_token") !== refreshToken) return Promise.reject(error);
          const { access_token } = response.data;
          localStorage.setItem("access_token", access_token);

          return api(originalRequest);
        } catch (refreshError) {
          if (localStorage.getItem("refresh_token") !== refreshToken ||
              !axios.isAxiosError(refreshError) || refreshError.response?.status !== 401) {
            return Promise.reject(refreshError);
          }
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          if (originalRequest.url !== "/auth/me") window.location.href = "/login";
        }
      } else if (originalRequest.url !== "/auth/me") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
