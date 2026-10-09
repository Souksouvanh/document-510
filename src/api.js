const API = "http://localhost:3001/api";

// ---- Login state (stored in this browser) ----
export const getToken = () => localStorage.getItem("auth_token");

export const getStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem("auth_user"));
    } catch {
        return null;
    }
};

export const logout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
};

export async function login(username, password) {
    const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Login failed");
    localStorage.setItem("auth_token", data.token);
    localStorage.setItem("auth_user", JSON.stringify(data.user));
    return data.user;
}

// ---- Requests (the token is sent with every call) ----
async function request(path, options = {}) {
    const token = getToken();
    const res = await fetch(`${API}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });
    if (res.status === 401) {
        const hadToken = !!token;
        logout();
        if (hadToken) window.dispatchEvent(new Event("auth:expired"));
        throw new Error("Session expired, please log in again");
    }
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Request failed: ${res.status}`);
    }
    return res.json();
}

// Remove null fields and turn createdAt into a number,
// so the data l
// ooks like the old stored data.
const fix = (d) => {
    const clean = Object.fromEntries(
        Object.entries(d).filter(([, v]) => v !== null)
    );
    return { ...clean, createdAt: new Date(d.createdAt).getTime() };
};

export const getDocuments = async () => (await request("/documents")).map(fix);

export const getDocument = async (id) => fix(await request(`/documents/${id}`));

export const getDocumentHistory = (id) => request(`/documents/${id}/history`);

export const getAuditLogs = (params = {}) => {
    const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== "" && v != null)
    ).toString();
    return request(`/audit${qs ? `?${qs}` : ""}`);
};

export const createDocument = async (doc) =>
    fix(await request("/documents", { method: "POST", body: JSON.stringify(doc) }));

export const updateDocument = async (id, doc) =>
    fix(await request(`/documents/${id}`, { method: "PUT", body: JSON.stringify(doc) }));

export const deleteDocument = (id) =>
    request(`/documents/${id}`, { method: "DELETE" });

// type = "in" or "out", year = e.g. 2026
export const nextCounter = async (type, year) =>
    (await request(`/counters/${type}/${year}/next`, { method: "POST" })).value;

export const setCounter = (type, year, value) =>
    request(`/counters/${type}/${year}`, { method: "PUT", body: JSON.stringify({ value }) });

export const getSettings = () => request("/settings");

export const saveSettings = (settings) =>
    request("/settings", { method: "PUT", body: JSON.stringify(settings) });

export const getUsers = () => request("/users");

export const createUser = (user) =>
    request("/users", { method: "POST", body: JSON.stringify(user) });

export const updateUser = (id, data) =>
    request(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) });

export const deleteUser = (id) =>
    request(`/users/${id}`, { method: "DELETE" });

