import api from "./api";

const content = {
    // =====================================
    // SUBJECTS
    // =====================================

    getSubjects: async (params = {}) => {
        const response = await api.get("/subjects/", {
            params,
        });

        return response.data;
    },

    // =====================================
    // TOPICS
    // =====================================

    getTopics: async (subjectId = null) => {
        const response = await api.get("/topics/", {
            params: subjectId
                ? { subject: subjectId }
                : {},
        });

        return response.data;
    },

    // =====================================
    // NOTES
    // =====================================

    getNotes: async (params = {}) => {
        const response = await api.get("/note/", {
            params,
        });

        return response.data;
    },

    // =====================================
    // BLOG POSTS
    // =====================================

    getPosts: async (params = {}) => {
        const response = await api.get("/posts/", {
            params,
        });

        return response.data;
    },

    getPost: async (slug) => {
        const response = await api.get(
            `/posts/${encodeURIComponent(slug)}/`
        );

        return response.data;
    },

    likePost: async (slug) => {
        const response = await api.post(
            `/posts/${encodeURIComponent(slug)}/like/`
        );

        return response.data;
    },

    // =====================================
    // COMMENTS
    // =====================================

    getPostComments: async (slug) => {
        const response = await api.get(
            `/posts/${encodeURIComponent(slug)}/comments/`
        );

        return response.data;
    },

    createPostComment: async (slug, data) => {
        const response = await api.post(
            `/posts/${encodeURIComponent(slug)}/comments/`,
            data
        );

        return response.data;
    },

    // =====================================
    // DAILY POSTS
    // =====================================

    getDailyPosts: async (params = {}) => {
        const response = await api.get("/dailypost/", {
            params,
        });

        return response.data;
    },

    getDailyPost: async (slug) => {
        const response = await api.get(
            `/dailypost/${encodeURIComponent(slug)}/`
        );

        return response.data;
    },

    // =====================================
    // CATEGORIES
    // =====================================

    getCategories: async () => {
        const response = await api.get("/categories/");

        return response.data;
    },


    getSubjects: async () => {
    const response = await api.get("/subjects/");
    return response.data;
},

getTopics: async (subjectId) => {
    const response = await api.get(
        `/topics/?subject=${subjectId}`
    );

    return response.data;
},

getNotes: async () => {
    const response = await api.get("/note/");
    return response.data;
},
};



export default content;