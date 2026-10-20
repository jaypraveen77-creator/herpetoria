const SESSION_KEY = "herpetoria_cloud_session_v1";
const LOCAL_MODE_KEY = "herpetoria_local_mode_v1";
const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || "");
export const cloudConfigured = Boolean(supabaseUrl && anonKey);
export const localModeKey = LOCAL_MODE_KEY;

export function readCloudSession() {
  try { const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); return session?.access_token && session?.user?.id ? session : null; }
  catch { return null; }
}
function saveSession(session) {
  if (session?.access_token && session?.user?.id) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}
function authHeaders(token) { return { apikey: anonKey, ...(token ? { Authorization: `Bearer ${token}` } : {}), "Content-Type": "application/json" }; }
async function parseResponse(response) {
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || data?.error || `Cloud request failed (${response.status})`);
  return data;
}
async function authRequest(path, body) {
  if (!cloudConfigured) throw new Error("Cloud sync is not configured. Add the Supabase environment variables before deploying.");
  return parseResponse(await fetch(`${supabaseUrl}/auth/v1/${path}`, { method: "POST", headers: authHeaders(), body: JSON.stringify(body) }));
}
export async function signIn(email, password) {
  const result = await authRequest("token?grant_type=password", { email: email.trim(), password });
  if (!result?.access_token || !result?.user?.id) throw new Error("Sign-in did not return a valid session.");
  const session = { ...result, expires_at: result.expires_at || Math.floor(Date.now() / 1000) + Number(result.expires_in || 3600) };
  saveSession(session); return session;
}
export async function signUp(email, password) {
  const result = await authRequest("signup", { email: email.trim(), password });
  if (!result?.access_token || !result?.user?.id) return { confirmationRequired: true, user: result?.user || null };
  const session = { ...result, expires_at: result.expires_at || Math.floor(Date.now() / 1000) + Number(result.expires_in || 3600) };
  saveSession(session); return { session };
}
export async function signOut(session) {
  try { if (session?.access_token && cloudConfigured) await fetch(`${supabaseUrl}/auth/v1/logout`, { method: "POST", headers: authHeaders(session.access_token) }); }
  finally { saveSession(null); }
}
async function validSession(session) {
  let active = readCloudSession() || session;
  if (!active?.access_token) throw new Error("Please sign in to continue.");
  if (Number(active.expires_at || 0) > Math.floor(Date.now() / 1000) + 60) return active;
  if (!active.refresh_token) { saveSession(null); throw new Error("Your session expired. Please sign in again."); }
  const refreshed = await authRequest("token?grant_type=refresh_token", { refresh_token: active.refresh_token });
  const next = { ...refreshed, expires_at: refreshed.expires_at || Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600) };
  saveSession(next); return next;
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
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Could not read a downloaded photo.")); reader.readAsDataURL(blob); });
}
function safeFileName(name) { return String(name || "photo.jpg").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 90) || "photo.jpg"; }
async function uploadPhoto(session, path, dataUrl) {
  const current = await validSession(session);
  const blob = dataUrlToBlob(dataUrl);
  if (blob.size > 10 * 1024 * 1024) throw new Error("A photograph exceeds the 10 MB cloud limit. Resize it before syncing.");
  const response = await fetch(`${supabaseUrl}/storage/v1/object/herpetoria-private/${path.split("/").map(encodeURIComponent).join("/")}`, { method: "POST", headers: { apikey: anonKey, Authorization: `Bearer ${current.access_token}`, "Content-Type": blob.type || "application/octet-stream", "x-upsert": "true" }, body: blob });
  await parseResponse(response);
}
async function downloadPhoto(session, path) {
  const current = await validSession(session);
  const response = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/herpetoria-private/${path.split("/").map(encodeURIComponent).join("/")}`, { headers: { apikey: anonKey, Authorization: `Bearer ${current.access_token}` } });
  if (!response.ok) { await parseResponse(response); }
  return blobToDataUrl(await response.blob());
}
async function prepareRecordsForCloud(records, session, userId) {
  const prepared = [];
  for (const record of records || []) {
    const photos = [];
    const sourcePhotos = Array.isArray(record.photos) && record.photos.length ? record.photos : (record.photoData ? [{ name: record.photoName || "Photograph", data: record.photoData }] : []);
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
    const clean = { ...record, photos, photoData: undefined };
    prepared.push(clean);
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
  return { workspace: { observations: await hydrateRecords(row.observations || [], current), projects: row.projects || [], settings: row.settings || {}, updatedAt: row.updated_at }, session: current };
}
export async function hydrateCloudRecords(records, session) { return hydrateRecords(records, session); }
function mergeNewestById(remoteRows, localRows) {
  const merged = new Map();
  for (const row of [...(remoteRows || []), ...(localRows || [])]) {
    if (!row?.id) continue;
    const previous = merged.get(row.id);
    const rowTime = Date.parse(row.updatedAt || row.createdAt || 0) || 0;
    const previousTime = Date.parse(previous?.updatedAt || previous?.createdAt || 0) || 0;
    if (!previous || rowTime >= previousTime) merged.set(row.id, row);
  }
  return [...merged.values()];
}
export async function saveWorkspace(session, workspace, { settingsChanged = true } = {}) {
  const current = await validSession(session);
  const { data: rows, session: latestSession } = await apiFetch("/rest/v1/herpetoria_workspaces?select=user_id,observations,projects,settings,updated_at&limit=1", current, { method: "GET" });
  const remote = Array.isArray(rows) ? rows[0] : null;
  // Merge at save time too, so separate devices do not blindly replace each other's record arrays.
  const mergedObservations = mergeNewestById(remote?.observations || [], workspace.observations || []);
  const mergedProjects = mergeNewestById(remote?.projects || [], workspace.projects || []);
  const chosenSettings = settingsChanged || !remote ? (workspace.settings || {}) : (remote.settings || workspace.settings || {});
  const observations = await prepareRecordsForCloud(mergedObservations, latestSession, latestSession.user.id);
  const payload = { user_id: latestSession.user.id, observations, projects: mergedProjects, settings: chosenSettings, updated_at: new Date().toISOString() };
  await apiFetch("/rest/v1/herpetoria_workspaces?on_conflict=user_id", latestSession, { method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(payload) });
  return { session: readCloudSession() || latestSession, observations, projects: mergedProjects, settings: chosenSettings };
}
