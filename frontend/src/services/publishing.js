import api from "./api";


const publishing = {

    // =====================================
    // PUBLIC CONTENT
    // =====================================

    publicList: async (params = {}) => {

        const response = await api.get(
            "/publishing/public/",
            { params }
        );

        return response.data;

    },


    publicDetail: async (slug) => {

        const response = await api.get(
            `/publishing/public/${slug}/`
        );

        return response.data;

    },


    // =====================================
    // CONTENT MANAGEMENT
    // =====================================

    manage: async (params = {}) => {

        const response = await api.get(
            "/publishing/manage/",
            { params }
        );

        return response.data;

    },


    create: async (data) => {

        const response = await api.post(
            "/publishing/manage/",
            data
        );

        return response.data;

    },


    createContent: async (data) => {

        const response = await api.post(
            "/publishing/manage/",
            data
        );

        return response.data;

    },


    detail: async (slug) => {

        const response = await api.get(
            `/publishing/manage/${slug}/`
        );

        return response.data;

    },


    update: async (slug, data) => {

        const response = await api.patch(
            `/publishing/manage/${slug}/`,
            data
        );

        return response.data;

    },


    delete: async (slug) => {

        const response = await api.delete(
            `/publishing/manage/${slug}/`
        );

        return response.data;

    },


    // =====================================
    // CONTRIBUTOR WORKFLOW
    // =====================================

    submit: async (id) => {

        const response = await api.post(
            `/publishing/${id}/submit/`
        );

        return response.data;

    },


    // =====================================
    // AUTHOR PUBLISHING
    // =====================================

    publish: async (id) => {

        const response = await api.post(
            `/publishing/${id}/publish/`
        );

        return response.data;

    },


    archive: async (id) => {

        const response = await api.post(
            `/publishing/${id}/archive/`
        );

        return response.data;

    },


    // =====================================
    // EDITORIAL REVIEW
    // =====================================

    review: async (id, data) => {

        const response = await api.post(
            `/publishing/${id}/review/`,
            data
        );

        return response.data;

    },


    reviewQueue: async () => {

        const response = await api.get(
            "/publishing/manage/",
            {
                params: {
                    status: "submitted",
                },
            }
        );

        return response.data;

    },


    inReview: async () => {

        const response = await api.get(
            "/publishing/manage/",
            {
                params: {
                    status: "in_review",
                },
            }
        );

        return response.data;

    },


    reviewHistory: async () => {

        const response = await api.get(
            "/publishing/reviews/"
        );

        return response.data;

    },


    finalApproval: async (id, feedback = "") => {

        const response = await api.post(
            `/publishing/${id}/review/`,
            {
                decision: "approved",
                feedback,
            }
        );

        return response.data;

    },


    // =====================================
    // CONTENT VIEWS AND VERSIONS
    // =====================================

    recordView: async (id) => {

        const response = await api.post(
            `/publishing/${id}/view/`
        );

        return response.data;

    },


    versions: async (id) => {

        const response = await api.get(
            `/publishing/${id}/versions/`
        );

        return response.data;

    },

};


export default publishing;