import api from "./api";

const engagement = {

    // LIKE / UNLIKE
    like: async (id) => {
        const response = await api.post(
            `/engagement/content/${id}/like/`
        );

        return response.data;
    },

    // BOOKMARK / REMOVE BOOKMARK
    bookmark: async (id) => {
        const response = await api.post(
            `/engagement/content/${id}/bookmark/`
        );

        return response.data;
    },

    // MY BOOKMARKS
    myBookmarks: async () => {
        const response = await api.get(
            "/engagement/bookmarks/"
        );

        return response.data;
    },

    // SHARE CONTENT
    share: async (id, platform = "link") => {
        const response = await api.post(
            `/engagement/content/${id}/share/`,
            { platform }
        );

        return response.data;
    },

    // GET COMMENTS
    comments: async (id) => {
        const response = await api.get(
            `/engagement/content/${id}/comments/`
        );

        return response.data;
    },

    // CREATE COMMENT
    createComment: async (id, body, parent = null) => {
        const response = await api.post(
            `/engagement/content/${id}/comments/`,
            {
                body,
                parent
            }
        );

        return response.data;
    },

    // GET REPLIES
    replies: async (commentId) => {
        const response = await api.get(
            `/engagement/comments/${commentId}/replies/`
        );

        return response.data;
    },

    // UPDATE COMMENT
    updateComment: async (commentId, body) => {
        const response = await api.patch(
            `/engagement/comments/${commentId}/`,
            { body }
        );

        return response.data;
    },

    // DELETE COMMENT
    deleteComment: async (commentId) => {
        const response = await api.delete(
            `/engagement/comments/${commentId}/`
        );

        return response.data;
    },

    // ENGAGEMENT SUMMARY
    summary: async (id) => {
        const response = await api.get(
            `/engagement/content/${id}/summary/`
        );

        return response.data;
    },

    // REPORT CONTENT
    report: async (data) => {
        const response = await api.post(
            "/engagement/reports/create/",
            data
        );

        return response.data;
    },

};

export default engagement;