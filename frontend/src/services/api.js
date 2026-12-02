import axios from "axios";

// The URL must point to the Django API root.
// Example: http://127.0.0.1:8000/api
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Track refresh requests to prevent multiple simultaneous refreshes.
let isRefreshing = false;
let waitingRequests = [];

const processQueue = (error, token = null) => {
    waitingRequests.forEach((request) => {
        if (error) {
            request.reject(error);
        } else {
            request.resolve(token);
        }
    });

    waitingRequests = [];
};

const clearAuthentication = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    window.dispatchEvent(new Event("auth:logout"));
};

// Attach the access token to outgoing requests.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("access_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Let the browser/Axios set the multipart boundary.
        if (config.data instanceof FormData) {
            if (typeof config.headers.delete === "function") {
                config.headers.delete("Content-Type");
            } else {
                delete config.headers["Content-Type"];
            }
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle expired access tokens.
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.includes("/auth/login/") ||
            originalRequest.url?.includes("/auth/refresh/") ||
            originalRequest.url?.includes("/auth/register/")
        ) {
            return Promise.reject(error);
        }

        const refreshToken = localStorage.getItem("refresh_token");

        if (!refreshToken) {
            clearAuthentication();
            return Promise.reject(error);
        }

        // If another request is already refreshing the token,
        // wait for that request to finish.
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                waitingRequests.push({ resolve, reject });
            }).then((newToken) => {
                originalRequest.headers =
                    originalRequest.headers || {};

                originalRequest.headers.Authorization =
                    `Bearer ${newToken}`;

                return api(originalRequest);
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const response = await axios.post(
                `${API_BASE_URL}/auth/refresh/`,
                {
                    refresh: refreshToken,
                }
            );

            const newAccessToken = response.data.access;

            if (!newAccessToken) {
                throw new Error(
                    "The server did not return a new access token."
                );
            }

            localStorage.setItem(
                "access_token",
                newAccessToken
            );

            // SimpleJWT may return a rotated refresh token.
            if (response.data.refresh) {
                localStorage.setItem(
                    "refresh_token",
                    response.data.refresh
                );
            }

            processQueue(null, newAccessToken);

            originalRequest.headers =
                originalRequest.headers || {};

            originalRequest.headers.Authorization =
                `Bearer ${newAccessToken}`;

            return api(originalRequest);

        } catch (refreshError) {
            processQueue(refreshError);

            clearAuthentication();

            return Promise.reject(refreshError);

        } finally {
            isRefreshing = false;
        }
    }
);

export default api;