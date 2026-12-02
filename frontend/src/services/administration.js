import api from "./api";

const administration = {

    users: async (params = {}) => {

        const response = await api.get(
            "/auth/users/",
            { params }
        );

        return response.data;
    },

    invite: async (data) => {

        const response = await api.post(
            "/auth/invitations/create/",
            data
        );

        return response.data;
    },

    invitations: async (params = {}) => {

        const response = await api.get(
            "/auth/invitations/",
            { params }
        );

        return response.data;
    },

    revokeInvitation: async (invitationId) => {

        const response = await api.post(
            `/auth/invitations/${invitationId}/revoke/`
        );

        return response.data;
    },

    updateRole: async (userId, role) => {

        const response = await api.patch(
            `/auth/users/${userId}/role/`,
            { role }
        );

        return response.data;
    },

    updateAccountStatus: async (userId, isActive) => {

        const response = await api.patch(
            `/auth/users/${userId}/account/`,
            {
                is_active: isActive,
            }
        );

        return response.data;
    },

};

export default administration;