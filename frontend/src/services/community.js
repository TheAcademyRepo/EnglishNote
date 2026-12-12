import api from "./api";

const COMMUNITY = "/community";

export async function getMyProfile() {
    const { data } = await api.get(`${COMMUNITY}/profile/me/`);
    return data;
}

export async function updateMyProfile(values) {
    const form = new FormData();
    Object.entries(values).forEach(([key, value]) => {
        if (value !== undefined && value !== null) form.append(key, value);
    });
    const { data } = await api.patch(`${COMMUNITY}/profile/me/`, form);
    return data;
}

export async function getPublicProfile(username) {
    const { data } = await api.get(`${COMMUNITY}/profile/${encodeURIComponent(username)}/`);
    return data;
}

export async function getProfileStatistics(username) {
    const { data } = await api.get(`${COMMUNITY}/profile/${encodeURIComponent(username)}/statistics/`);
    return data;
}

export async function getProfileContent(username) {
    const { data } = await api.get(`${COMMUNITY}/profile/${encodeURIComponent(username)}/content/`);
    return Array.isArray(data) ? data : (data.results || []);
}

export async function toggleFollow(username) {
    const { data } = await api.post(`${COMMUNITY}/follow/${encodeURIComponent(username)}/`);
    return data;
}


export async function getPeople(params = {}) {
    const { data } = await api.get(`${COMMUNITY}/people/`, { params });
    return data;
}
