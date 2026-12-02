import api from "./api";

const adminDashboard = {

    statistics: async () => {

        const response = await api.get(
            "/dashboard/statistics/"
        );

        return response.data;
    },

    activity: async (params = {}) => {

        const response = await api.get(
            "/dashboard/activity/",
            { params }
        );

        return response.data;
    },

};

export default adminDashboard;