const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3001/api`;
// ---- Login state (stored in this browser) ----
export const getToken = () => localStorage.getItem("auth_token");

export const getStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem("auth_user"));
    } catch {
        return null;
    }
};

export const logout = (notifyServer = true) => {
    const token = getToken();
    if (notifyServer && token) {
        fetch(`${API}/auth/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
    }
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
};

// Build an Error that carries the HTTP status and Retry-After header,
// so the UI can tell 401 (wrong password) from 429 (too many attempts).
function makeError(res, data, fallback) {
    const err = new Error(data.error || fallback);
    err.status = res.status;
    err.retryAfter = res.headers.get("Retry-After"); // seconds, or null
    return err;
}

export async function login(username, password) {
    const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw makeError(res, data, "Login failed");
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
            ...options.headers,
        },
    });

    if (res.status === 401 && !path.startsWith("/auth/login")) {
        const hadToken = !!token;
        logout(false);
        if (hadToken) window.dispatchEvent(new Event("auth:expired"));
        const err = new Error("Session expired, please log in again");
        err.status = 401;
        throw err;
    }

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw makeError(res, data, `Request failed: ${res.status}`);
    }

    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}
// Remove null fields and turn createdAt into a number,
// so the data looks like the old stored data.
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

// Peek next number WITHOUT incrementing the counter
export const peekCounter = async (type, year) =>
    (await request(`/counters/${type}/${year}/peek`)).value;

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

export const forceLogoutUser = (id) =>
    request(`/users/${id}/force-logout`, { method: "POST" });