import api from "./api";

const dashboard = {

    overview: async () => {

        const response = await api.get(
            "/dashboard/overview/"
        );

        return response.data;
    },

    statistics: async () => {

        const response = await api.get(
            "/dashboard/statistics/"
        );

        return response.data;
    },

    authorAnalytics: async (days = 30) => {
        const response = await api.get("/dashboard/author-analytics/", {
            params: { days },
        });
        return response.data;
    },

    activityLogs: async (params = {}) => {

        const response = await api.get(
            "/dashboard/activity-logs/",
            { params }
        );

        return response.data;
    },

};

export default dashboard;