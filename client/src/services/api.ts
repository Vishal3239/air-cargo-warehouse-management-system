import axios from "axios";

/**
 * Configures a shared Axios instance for backend API communication.
 */
const api = axios.create({
  // baseURL: "http://localhost:5000/api",
    baseURL: import.meta.env.DEV ? "http://localhost:5000/api" : "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

/**
 * Exports the configured API client for all frontend services.
 */
export default api;