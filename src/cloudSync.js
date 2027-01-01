const SESSION_KEY = "herpetoria_cloud_session_v1";
const LOCAL_MODE_KEY = "herpetoria_local_mode_v1";
const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || "");
export const cloudConfigured = Boolean(supabaseUrl && anonKey);
export const localModeKey = LOCAL_MODE_KEY;

function appRedirectUrl() {
  if (typeof window === "undefined" || !window.location?.origin) return "";
  return window.location.origin;
}

function friendlyAuthError(data, status) {
  const code = String(data?.error_code || data?.code || "").toLowerCase();
  const raw = String(data?.msg || data?.message || data?.error_description || data?.error || "").trim();
  const lower = raw.toLowerCase();
  if (status === 429 || code === "over_email_send_rate_limit" || lower.includes("rate limit") || lower.includes("only request this after")) {
    return "Email already sent recently. Please check your inbox (and spam folder) and wait about 60 seconds before trying again.";
  }
  if (code === "invalid_credentials" || lower.includes("invalid login credentials")) {
    return "Incorrect email address or password. Double-check your details or use Forgot password.";
  }
  if (code === "email_not_confirmed" || lower.includes("email not confirmed")) {
    return "Your email address has not been confirmed yet. Open the confirmation email in your inbox, then sign in here.";
  }
  if (code === "user_already_exists" || lower.includes("already registered")) {
    return "An account with this email already exists. Try signing in or using Forgot password.";
  }
  if (code === "otp_expired" || lower.includes("expired") || lower.includes("invalid token")) {
    return "This email link has expired or was already used. Request a new link and try again.";
  }
  if (code === "weak_password") {
    return "Choose a stronger password (at least 8 characters).";
  }
  return raw || `Cloud request failed (${status})`;
}

export function readCloudSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return session?.access_token && session?.user?.id ? session : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  if (session?.access_token && session?.user?.id) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

function authHeaders(token) {
  return {
    apikey: anonKey,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "Content-Type": "application/json",
  };
}

async function parseResponse(response) {
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  if (!response.ok) throw new Error(friendlyAuthError(data, response.status));
  return data;
}

async function authRequest(path, body, method = "POST", token = "") {
  if (!cloudConfigured) throw new Error("Cloud sync is not configured. Add the Supabase environment variables before deploying.");
  return parseResponse(
    await fetch(`${supabaseUrl}/auth/v1/${path}`, {
      method,
      headers: authHeaders(token),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  );
}

function buildSession(result) {
  return {
    ...result,
    expires_at: result.expires_at || Math.floor(Date.now() / 1000) + Number(result.expires_in || 3600),
  };
}

export async function consumeAuthCallbackFromUrl() {
  if (typeof window === "undefined") return null;
  const rawHash = window.location.hash.replace(/^#/, "");
  const rawSearch = window.location.search.replace(/^\?/, "");
  if (!rawHash && !rawSearch) return null;

  const hashParams = new URLSearchParams(rawHash);
  const searchParams = new URLSearchParams(rawSearch);
  const getParam = name => hashParams.get(name) || searchParams.get(name) || "";

  const error = getParam("error_description") || getParam("error");
  const accessToken = getParam("access_token");
  const refreshToken = getParam("refresh_token");
  const expiresIn = getParam("expires_in");
  const expiresAt = getParam("expires_at");
  const type = getParam("type");

  if (!error && !accessToken) return null;

  // Strip sensitive tokens/errors from the address bar immediately.
  const cleanUrl = `${window.location.pathname}#observations`;
  window.history.replaceState(window.history.state || {}, "", cleanUrl);

  if (error) {
    return {
      error: friendlyAuthError({ error_description: decodeURIComponent(error.replace(/\+/g, " ")) }, 400),
      type,
    };
  }

  if (!cloudConfigured) return { error: "Cloud sync is not configured on this deployment.", type };

  try {
    const user = await authRequest("user", undefined, "GET", accessToken);
    if (!user?.id) throw new Error("Could not verify your account session.");
    const session = buildSession({
      access_token: accessToken,
      refresh_token: refreshToken || "",
      expires_in: Number(expiresIn || 3600),
      expires_at: expiresAt ? Number(expiresAt) : undefined,
      token_type: "bearer",
      user,
    });
    saveSession(session);
    return { session, type };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not complete sign-in from the email link.", type };
  }
}

export async function signIn(email, password) {
  const result = await authRequest("token?grant_type=password", { email: email.trim(), password });
  if (!result?.access_token || !result?.user?.id) throw new Error("Sign-in did not return a valid session.");
  const session = buildSession(result);
  saveSession(session);
  return session;
}

export async function signUp(email, password) {
  const redirectTo = appRedirectUrl();
  const path = redirectTo ? `signup?redirect_to=${encodeURIComponent(redirectTo)}` : "signup";
  const result = await authRequest(path, { email: email.trim(), password });
  if (!result?.access_token || !result?.user?.id) return { confirmationRequired: true, user: result?.user || null };
  const session = buildSession(result);
  saveSession(session);
  return { session };
}

export async function resetPassword(email) {
  const redirectTo = appRedirectUrl();
  const path = redirectTo ? `recover?redirect_to=${encodeURIComponent(redirectTo)}` : "recover";
  await authRequest(path, { email: email.trim() });
  return true;
}

export async function updatePassword(session, newPassword) {
  const current = await validSession(session);
  const updatedUser = await authRequest("user", { password: newPassword }, "PUT", current.access_token);
  const next = { ...current, user: updatedUser?.id ? updatedUser : current.user };
  saveSession(next);
  return next;
}

export async function signOut(session) {
  try {
    if (session?.access_token && cloudConfigured) {
      await fetch(`${supabaseUrl}/auth/v1/logout`, { method: "POST", headers: authHeaders(session.access_token) });
    }
  } finally {
    saveSession(null);
  }
}

async function validSession(session) {
  let active = readCloudSession() || session;
  if (!active?.access_token) throw new Error("Please sign in to continue.");
  if (Number(active.expires_at || 0) > Math.floor(Date.now() / 1000) + 60) return active;
  if (!active.refresh_token) {
    saveSession(null);
    throw new Error("Your session expired. Please sign in again.");
  }
  const refreshed = await authRequest("token?grant_type=refresh_token", { refresh_token: active.refresh_token });
  const next = buildSession(refreshed);
  saveSession(next);
  return next;
}

async function apiFetch(path, session, options = {}) {
  const current = await validSession(session);
  const headers = { apikey: anonKey, Authorization: `Bearer ${current.access_token}`, ...(options.headers || {}) };
  const response = await fetch(`${supabaseUrl}${path}`, { ...options, headers });
  return { data: await parseResponse(response), session: current };
}

function dataUrlToBlob(dataUrl) {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl || "");
  if (!match) throw new Error("Unsupported photo data format.");
  const mime = match[1] || "application/octet-stream";
  const bytes = match[2] ? Uint8Array.from(atob(match[3]), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(match[3]));
  return new Blob([bytes], { type: mime });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read a downloaded photo."));
    reader.readAsDataURL(blob);
  });
}

function safeFileName(name) {
  return String(name || "photo.jpg").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 90) || "photo.jpg";
}

async function uploadPhoto(session, path, dataUrl) {
  const current = await validSession(session);
  const blob = dataUrlToBlob(dataUrl);
  if (blob.size > 10 * 1024 * 1024) throw new Error("A photograph exceeds the 10 MB cloud limit. Resize it before syncing.");
  const response = await fetch(`${supabaseUrl}/storage/v1/object/herpetoria-private/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${current.access_token}`,
      "Content-Type": blob.type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: blob,
  });
  await parseResponse(response);
}

async function downloadPhoto(session, path) {
  const current = await validSession(session);
  const response = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/herpetoria-private/${path.split("/").map(encodeURIComponent).join("/")}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${current.access_token}` },
  });
  if (!response.ok) await parseResponse(response);
  return blobToDataUrl(await response.blob());
}

async function prepareRecordsForCloud(records, session, userId) {
  const prepared = [];
  for (const record of records || []) {
    const photos = [];
    const sourcePhotos = Array.isArray(record.photos) && record.photos.length
      ? record.photos
      : (record.photoData ? [{ name: record.photoName || "Photograph", data: record.photoData }] : []);
    for (let i = 0; i < sourcePhotos.length; i += 1) {
      const photo = sourcePhotos[i] || {};
      let storagePath = photo.storagePath || "";
      if (!storagePath && photo.data) {
        const ext = safeFileName(photo.name || "photo.jpg");
        storagePath = `${userId}/${safeFileName(record.id || crypto.randomUUID())}/${i}-${ext}`;
        await uploadPhoto(session, storagePath, photo.data);
      }
      photos.push({ name: photo.name || `Photo ${i + 1}`, ...(storagePath ? { storagePath } : {}), ...(photo.data && !storagePath ? { data: photo.data } : {}) });
    }
    prepared.push({ ...record, photos, photoData: undefined });
  }
  return prepared;
}

async function hydrateRecords(records, session) {
  const hydrated = [];
  for (const record of records || []) {
    const photos = [];
    for (const photo of record.photos || []) {
      if (photo.storagePath && !photo.data) {
        try { photos.push({ ...photo, data: await downloadPhoto(session, photo.storagePath) }); }
        catch { photos.push({ ...photo, data: "" }); }
      } else photos.push(photo);
    }
    hydrated.push({ ...record, photos, photoData: photos[0]?.data || "" });
  }
  return hydrated;
}

export async function loadWorkspace(session) {
  const { data, session: current } = await apiFetch("/rest/v1/herpetoria_workspaces?select=user_id,observations,projects,settings,updated_at&limit=1", session, { method: "GET" });
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { workspace: null, session: current };
  return {
    workspace: {
      observations: await hydrateRecords(row.observations || [], current),
      projects: row.projects || [],
      settings: row.settings || {},
      updatedAt: row.updated_at,
    },
    session: current,
  };
}

export async function hydrateCloudRecords(records, session) {
  return hydrateRecords(records, session);
}

function mergeNewestById(remoteRows, localRows, deletedIds = []) {
  const deletedSet = new Set(deletedIds || []);
  const merged = new Map();
  for (const row of [...(remoteRows || []), ...(localRows || [])]) {
    if (!row?.id || deletedSet.has(row.id)) continue;
    const previous = merged.get(row.id);
    const rowTime = Date.parse(row.updatedAt || row.createdAt || 0) || 0;
    const previousTime = Date.parse(previous?.updatedAt || previous?.createdAt || 0) || 0;
    if (!previous || rowTime >= previousTime) merged.set(row.id, row);
  }
  return [...merged.values()];
}

export async function saveWorkspace(session, workspace, { settingsChanged = true, deletedObservationIds = [], deletedProjectIds = [] } = {}) {
  const current = await validSession(session);
  const { data: rows, session: latestSession } = await apiFetch("/rest/v1/herpetoria_workspaces?select=user_id,observations,projects,settings,updated_at&limit=1", current, { method: "GET" });
  const remote = Array.isArray(rows) ? rows[0] : null;
  // Filter out explicitly deleted IDs before merging so deletions stay deleted across syncs.
  const mergedObservations = mergeNewestById(remote?.observations || [], workspace.observations || [], deletedObservationIds);
  const mergedProjects = mergeNewestById(remote?.projects || [], workspace.projects || [], deletedProjectIds);
  const chosenSettings = settingsChanged || !remote ? (workspace.settings || {}) : (remote.settings || workspace.settings || {});
  const observations = await prepareRecordsForCloud(mergedObservations, latestSession, latestSession.user.id);
  const payload = { user_id: latestSession.user.id, observations, projects: mergedProjects, settings: chosenSettings, updated_at: new Date().toISOString() };
  await apiFetch("/rest/v1/herpetoria_workspaces?on_conflict=user_id", latestSession, {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(payload),
  });
  return { session: readCloudSession() || latestSession, observations, projects: mergedProjects, settings: chosenSettings };
}
