/** Local-only backup helpers. JSON backups preserve exact coordinates for faithful restore. */
export const BACKUP_FORMAT = "herpetoria-backup";
export const BACKUP_VERSION = 1;

function validCoordinatePair(record) {
  const latText = String(record?.latitude ?? "").trim();
  const lonText = String(record?.longitude ?? "").trim();
  if (!latText || !lonText) return null;
  const latitude = Number(latText);
  const longitude = Number(lonText);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

/** Default CSV sharing policy: Open=exact, Obscured=rounded to ~1 km, Private=omitted. */
export function recordsForCsvExport(records) {
  return records.map(record => {
    const copy = { ...record };
    const privacy = ["Open", "Obscured", "Private"].includes(record?.geoPrivacy) ? record.geoPrivacy : "Private";
    copy.geoPrivacy = privacy;
    const coordinates = validCoordinatePair(record);
    if (privacy === "Private" || !coordinates) {
      copy.latitude = "";
      copy.longitude = "";
    } else if (privacy === "Obscured") {
      copy.latitude = (Math.round(coordinates.latitude * 100) / 100).toFixed(2);
      copy.longitude = (Math.round(coordinates.longitude * 100) / 100).toFixed(2);
    }
    return copy;
  });
}

export function createBackupPayload(records, settings = {}, projects = []) {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    coordinateNote: "Full-fidelity local backup: exact coordinates and local profile/settings may be included. Keep this file private.",
    records,
    settings,
    projects: Array.isArray(projects) ? projects : []
  };
}

/** Strict outer-shape and record-ID validation; legacy record fields are otherwise preserved. */
export function parseBackupPayload(input) {
  let payload;
  try { payload = typeof input === "string" ? JSON.parse(input) : input; }
  catch { throw new Error("This file is not valid JSON."); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || payload.format !== BACKUP_FORMAT || payload.formatVersion !== BACKUP_VERSION || !Array.isArray(payload.records)) {
    throw new Error("This is not a supported Herpetoria backup (format version 1 expected).");
  }
  if (payload.records.length > 100000) throw new Error("The backup contains too many records to restore safely.");
  const seen = new Set();
  for (let i = 0; i < payload.records.length; i += 1) {
    const record = payload.records[i];
    if (!record || typeof record !== "object" || Array.isArray(record) || typeof record.id !== "string" || !record.id.trim()) {
      throw new Error(`Record ${i + 1} is invalid: a non-empty string ID is required.`);
    }
    if (seen.has(record.id)) throw new Error(`Duplicate record ID in backup: ${record.id}`);
    seen.add(record.id);
    for (const key of ["species", "commonName", "group", "observedAt", "location", "latitude", "longitude", "habitat", "microhabitat", "behaviour", "confidence", "weather", "temperature", "humidity", "notes", "geoPrivacy", "visibility", "photoName", "photoData", "lifeStage"]) {
      if (record[key] != null && typeof record[key] !== "string" && typeof record[key] !== "number") {
        throw new Error(`Record ${i + 1} has an invalid ${key} field.`);
      }
    }
    if (record.photoData != null && record.photoData !== "" && (typeof record.photoData !== "string" || !record.photoData.startsWith("data:image/"))) {
      throw new Error(`Record ${i + 1} contains invalid legacy photograph data.`);
    }
    if (record.photos != null && (!Array.isArray(record.photos) || record.photos.some(photo => !photo || typeof photo !== "object" || (photo.name != null && typeof photo.name !== "string") || typeof photo.data !== "string" || !photo.data.startsWith("data:image/")))) {
      throw new Error(`Record ${i + 1} contains an invalid photograph entry.`);
    }
    const latitude = String(record.latitude ?? "").trim();
    const longitude = String(record.longitude ?? "").trim();
    if (Boolean(latitude) !== Boolean(longitude)) throw new Error(`Record ${i + 1} has an incomplete coordinate pair.`);
    if (latitude && (!Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90 || !Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180)) {
      throw new Error(`Record ${i + 1} has out-of-range coordinates.`);
    }
    if (record.count != null && record.count !== "" && (!Number.isInteger(Number(record.count)) || Number(record.count) < 1)) {
      throw new Error(`Record ${i + 1} has an invalid individual count.`);
    }
  }
  const rawSettings = payload.settings && typeof payload.settings === "object" && !Array.isArray(payload.settings) ? payload.settings : null;
  const settings = rawSettings ? {
    profileName: typeof rawSettings.profileName === "string" ? rawSettings.profileName.slice(0, 120) : "",
    role: typeof rawSettings.role === "string" ? rawSettings.role.slice(0, 120) : "Field naturalist",
    organisation: typeof rawSettings.organisation === "string" ? rawSettings.organisation.slice(0, 200) : "",
    appName: typeof rawSettings.appName === "string" ? rawSettings.appName.slice(0, 32) : "Herpetoria",
    caption: typeof rawSettings.caption === "string" ? rawSettings.caption.slice(0, 64) : "Explore. Observe. Document.",
    accent: typeof rawSettings.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(rawSettings.accent) ? rawSettings.accent : "#174b3e",
    compactMode: rawSettings.compactMode === true
  } : null;
  const projects = Array.isArray(payload.projects) ? payload.projects.filter(project => project && typeof project === "object" && !Array.isArray(project) && typeof project.id === "string" && typeof project.name === "string").map(project => ({
    id: project.id.slice(0, 160), name: project.name.slice(0, 120), code: typeof project.code === "string" ? project.code.slice(0, 24) : "", site: typeof project.site === "string" ? project.site.slice(0, 200) : "", targetTaxa: typeof project.targetTaxa === "string" ? project.targetTaxa.slice(0, 200) : "", startDate: typeof project.startDate === "string" ? project.startDate.slice(0, 10) : "", endDate: typeof project.endDate === "string" ? project.endDate.slice(0, 10) : "", status: ["Planning", "Active", "Paused", "Completed", "Archived"].includes(project.status) ? project.status : "Planning", objectives: typeof project.objectives === "string" ? project.objectives.slice(0, 3000) : "", methods: typeof project.methods === "string" ? project.methods.slice(0, 3000) : "", permits: typeof project.permits === "string" ? project.permits.slice(0, 2000) : "", notes: typeof project.notes === "string" ? project.notes.slice(0, 4000) : "", createdAt: typeof project.createdAt === "string" ? project.createdAt : null, updatedAt: typeof project.updatedAt === "string" ? project.updatedAt : null
  })) : undefined;
  return {
    records: payload.records,
    projects,
    settings,
    exportedAt: typeof payload.exportedAt === "string" ? payload.exportedAt : null
  };
}
