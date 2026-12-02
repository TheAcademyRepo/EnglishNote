import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const learningAPI = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach authentication token automatically
learningAPI.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("access_token") ||
      localStorage.getItem("access");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired access tokens
learningAPI.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("Your session may have expired.");
    }

    return Promise.reject(error);
  }
);

const learning = {
  // Get student's learning progress
  myProgress() {
    return learningAPI.get("/api/learning/my-progress/");
  },

  // Get student's reading history
  readingHistory() {
    return learningAPI.get("/api/learning/reading-history/");
  },

  // Open a lesson and record reading activity
  openNote(slug) {
    return learningAPI.post(
      `/api/learning/notes/${slug}/open/`
    );
  },

  // Update lesson progress
  updateProgress(slug, data) {
    return learningAPI.patch(
      `/api/learning/notes/${slug}/progress/`,
      data
    );
  },

  // Get progress for a specific lesson
  getNoteProgress(slug) {
    return learningAPI.get(
      `/api/learning/notes/${slug}/progress/`
    );
  },

  // Alternative method names for compatibility
  getMyProgress() {
    return this.myProgress();
  },

  getReadingHistory() {
    return this.readingHistory();
  },

  getProgress() {
    return this.myProgress();
  },

  getHistory() {
    return this.readingHistory();
  },
};

export { learningAPI };
export default learning;