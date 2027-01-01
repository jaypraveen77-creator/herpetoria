import React, { useEffect, useMemo, useRef, useState } from "react";
import speciesChecklist from "./species.json";
import * as exifr from "exifr";
import { validateObservation } from "./observationValidation.js";
import { normalizeObservationRecords, habitatCodes, microhabitatCodes } from "./observationData.js";
import { recordsForCsvExport, createBackupPayload, parseBackupPayload } from "./backupUtils.js";
import { csvCell } from "./csvUtils.js";
import { EthicalResource, PhotographyResource, FieldReference, Glossary } from "./ResourcePages.jsx";
import { Cladogram } from "./Cladogram.jsx";
import { WesternGhats } from "./WesternGhats.jsx";
import { ProjectsWorkspace } from "./Projects.jsx";
import { cloudConfigured, readCloudSession, consumeAuthCallbackFromUrl, loadWorkspace, saveWorkspace, hydrateCloudRecords, signOut as cloudSignOut } from "./cloudSync.js";
import { CloudAccess, CloudSetupRequired } from "./CloudAccess.jsx";
import {
  Activity, Amphora, ArrowDownToLine, Camera, Check, ChevronDown, CircleHelp, Menu, Mountain,
  ClipboardList, Compass, Download, Filter, Leaf, MapPin, Plus, Search, ShieldAlert,
  Trash2, Upload, X, BookOpen, Pencil, ShieldCheck, Camera as CameraIcon, GitBranch, BookMarked, ChevronRight, Settings as SettingsIcon, UserRound, Palette, CloudSun, Save, SlidersHorizontal, Eye, FolderKanban, Cloud, LogOut, LockKeyhole
} from "lucide-react";

const STORAGE_KEY = "herplog_observations_v1";
const SETTINGS_KEY = "herpetoria_settings_v1";
const DRAFT_KEY = "herplog_observation_draft_v1";
const PROJECTS_KEY = "herpetoria_research_projects_v1";
const DELETED_OBS_KEY = "herpetoria_deleted_obs_v1";
const DELETED_PROJECTS_KEY = "herpetoria_deleted_projects_v1";
function loadIdList(key) { try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value.filter(id => typeof id === "string" && id) : []; } catch { return []; } }
function saveIdList(key, list) { try { if (list.length) localStorage.setItem(key, JSON.stringify([...new Set(list)])); else localStorage.removeItem(key); } catch {} }
function loadProjects() { try { const value = JSON.parse(localStorage.getItem(PROJECTS_KEY) || "[]"); return Array.isArray(value) ? value.filter(p => p && typeof p.id === "string" && typeof p.name === "string") : []; } catch { return []; } }
// Preserve these stored labels for compatibility; codes are display aids, not new schema values.
const habitats = ["Scrub forest", "Grassland", "Wetland", "Plantation / ornamental", "Built-up", "Evergreen / semi-evergreen forest", "Deciduous forest", "Agricultural land", "Stream / river", "Other"];
const microhabitats = ["On tree trunk", "In rock crevice", "In built-up crevice", "Under / on log", "Under / on rock", "Open ground", "Under soil surface", "Leaf litter", "Ground with vegetation", "Inside water", "On shrub", "On wall", "On branch", "Other"];
const microhabitatShortCodes = {"On tree trunk":"OT", "In rock crevice":"RC", "In built-up crevice":"BC", "Under / on log":"UL", "Under / on rock":"UR", "Open ground":"OG", "Under soil surface":"US", "Leaf litter":"LL", "Ground with vegetation":"GV", "Inside water":"IW", "On shrub":"OS", "On wall":"OW", "On branch":"OB", "Other":"OH"};
const behaviourOptions = ["Not recorded", "Calling", "Foraging", "Feeding", "Basking", "Moving", "Resting", "Breeding / amplexus", "Egg laying", "Under refuge", "Swimming", "Defensive behaviour", "Other"];
const behaviourShortCodes = {"Not recorded":"NR", "Calling":"CA", "Foraging":"FO", "Feeding":"FE", "Basking":"BA", "Moving":"MV", "Resting":"RE", "Breeding / amplexus":"BR", "Egg laying":"EL", "Under refuge":"UR", "Swimming":"SW", "Defensive behaviour":"DB", "Other":"OT"};
const groups = ["Amphibian", "Reptile"];
const weatherOptions = ["Not recorded", "Sunny", "Partly cloudy", "Overcast", "Rain", "After rain", "Fog / mist", "Windy", "Thunderstorm"];
const lifeStages = ["Uncertain", "Egg", "Tadpole", "Juvenile", "Adult"];
const defaultSettings = { profileName: "", role: "Field naturalist", organisation: "", appName: "Herpetoria", caption: "Explore. Observe. Document.", accent: "#174b3e", compactMode: false };
function loadSettings() { try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; } catch { return defaultSettings; } }
function ChoiceChips({ label, value, options, onChange, icon: Icon, codes = {} }) { return <div className="choice-field"><div className="choice-label">{Icon && <Icon size={15}/>}<span>{label}</span></div><div className="choice-chips">{options.map(option => <button key={option} type="button" className={`choice-chip ${value === option ? "selected" : ""}`} aria-pressed={value === option} onClick={() => onChange(option)}>{option}{codes[option] && <small className="choice-code">{codes[option]}</small>}</button>)}</div></div>; }
function ChoiceSelect({ label, value, options, onChange, codes = {}, optionLabels = {}, disabledOptions = [], fullWidth = false }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, options.indexOf(value || options[0])));
  const selectRef = useRef(null);
  const selected = value || options[0];
  useEffect(() => { setActiveIndex(Math.max(0, options.indexOf(selected))); }, [selected]);
  useEffect(() => { if (!open) return undefined; const closeOutside = event => { if (!selectRef.current?.contains(event.target)) setOpen(false); }; document.addEventListener("pointerdown", closeOutside); return () => document.removeEventListener("pointerdown", closeOutside); }, [open]);
  const choose = option => { if (disabledOptions.includes(option)) return; onChange(option); setActiveIndex(options.indexOf(option)); setOpen(false); };
  return <div className={`field themed-select-field ${fullWidth ? "field-full" : ""}`}><span>{label}</span><div className="themed-select-wrap" ref={selectRef}>
    <button type="button" className="themed-select-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(v => !v)} onKeyDown={event => { if (event.key === "Escape") setOpen(false); if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActiveIndex(i => Math.min(i + 1, options.length - 1)); } if (event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActiveIndex(i => Math.max(i - 1, 0)); } if (event.key === "Enter" && open) { event.preventDefault(); choose(options[activeIndex]); } }}><span className="themed-select-value">{optionLabels?.[selected] ?? selected}{codes[selected] ? ` (${codes[selected]})` : ""}</span><ChevronDown size={16} className={open ? "select-chevron open" : "select-chevron"}/></button>
    {open && <div className="themed-select-menu" role="listbox" aria-label={label}>{options.map((option,index)=><button type="button" role="option" aria-selected={selected===option} disabled={disabledOptions.includes(option)} key={option} className={`themed-select-option ${selected===option ? "selected" : ""} ${activeIndex===index ? "active" : ""}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(option)}><span className="themed-option-label">{optionLabels?.[option] ?? option}{codes[option] ? ` (${codes[option]})` : ""}</span>{selected===option && <Check size={15}/>}</button>)}</div>}
  </div></div>;
}

function FilterSelect({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (!open) return undefined; const close = event => { if (!ref.current?.contains(event.target)) setOpen(false); }; document.addEventListener("pointerdown", close); return () => document.removeEventListener("pointerdown", close); }, [open]);
  return <div className="filter-choice" ref={ref}>
    <button type="button" className="filter-choice-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(v => !v)}>{value}<ChevronDown size={13} className={open ? "select-chevron open" : "select-chevron"}/></button>
    {open && <div className="filter-choice-menu" role="listbox" aria-label={label}>{options.map(option => <button type="button" role="option" aria-selected={value === option} key={option} className={`filter-choice-option ${value === option ? "selected" : ""}`} onClick={() => { onChange(option); setOpen(false); }}>{option}{value === option && <Check size={14}/>}</button>)}</div>}
  </div>;
}

function localDateTimeValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
const blank = {
  group: "", species: "", commonName: "", projectId: "", observedAt: localDateTimeValue(),
  latitude: "", longitude: "", location: "", habitat: "Scrub forest", microhabitat: "Leaf litter",
  count: "1", lifeStage: "Uncertain", behaviour: "Not recorded", confidence: "Probable",
  weather: "Not recorded", temperature: "", humidity: "", geoPrivacy: "Private",
  notes: "", photoName: "", photoData: "", photos: [], askForId: false, visibility: "Private"
};

function loadRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return normalizeObservationRecords(data);
  } catch { return []; }
}
function safeText(v) { return v == null ? "" : String(v); }
const inventoryCategories = ["Caecilians", "Frogs", "Toads", "Geckos", "Skinks", "Lizards", "Snakes", "Turtles & tortoises"];
function getInventoryCategory(sp) {
  const family = safeText(sp.family).toLowerCase().replace(/\s*\([^)]*\)$/, "");
  if (family === "bufonidae") return "Toads";
  // A common name containing “toad” does not make a species a true toad.
  if (sp.category === "Toads" && sp.sourceSheet === "Frogs") return "Frogs";
  if (sp.category && inventoryCategories.includes(sp.category)) return sp.category;
  if (sp.sourceSheet === "Caecii") return "Caecilians";
  if (sp.sourceSheet === "Frogs") return "Frogs";
  if (sp.sourceSheet === "Geckos") return "Geckos";
  if (sp.sourceSheet === "Skinks") return "Skinks";
  if (sp.sourceSheet === "Agamids") return "Lizards";
  if (sp.sourceSheet === "Serpentes") return "Snakes";
  return "Other";
}
function inventoryIcon(category) { return ["Caecilians", "Frogs", "Toads"].includes(category) ? "🐸" : "🐍"; }
function exportCSV(records) {
  const exportRecords = recordsForCsvExport(records);
  const columns = [
    ["record_id","id"], ["taxonomic_group","group"], ["scientific_name","species"],
    ["common_name","commonName"], ["observed_at","observedAt"], ["observation_time_basis","observationTimeBasis"], ["latitude","latitude"],
    ["longitude","longitude"], ["project_id","projectId"], ["project_name","projectName"], ["locality","location"], ["location_privacy","geoPrivacy"], ["habitat","habitat"], ["habitat_code","habitatCode"],
    ["microhabitat","microhabitat"], ["microhabitat_code","microhabitatCode"], ["individual_count","count"], ["life_stage","lifeStage"], ["weather","weather"], ["temperature_c","temperature"], ["humidity_percent","humidity"],
    ["behaviour","behaviour"], ["identification_confidence","confidence"], ["notes","notes"],
    ["photo_filename","photoName"], ["photo_filenames","photoNames"], ["ask_for_id","askForId"], ["visibility","visibility"], ["record_status","status"], ["created_at","createdAt"], ["updated_at","updatedAt"], ["schema_version","schemaVersion"]
  ];
  const lines = [
    columns.map(c => csvCell(c[0])).join(","),
    ...exportRecords.map(r => columns.map(c => csvCell(r[c[1]])).join(","))
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `herplog-observations-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
function downloadJsonBackup(records, settings, projects = []) {
  const blob = new Blob([JSON.stringify(createBackupPayload(records, settings, projects), null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `herpetoria-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function resizeImageForStorage(file) {
  const source = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image could not be decoded")); };
    img.src = url;
  });
  const maxEdge = 1800;
  const scale = Math.min(1, maxEdge / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is unavailable in this browser");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL("image/jpeg", 0.82);
  if (!data.startsWith("data:image/jpeg;")) throw new Error("Image could not be compressed");
  return data;
}

export default function App() {
  const [records, setRecords] = useState(loadRecords);
  const [projects, setProjects] = useState(loadProjects);
  const [settings, setSettings] = useState(loadSettings);
  const [cloudSession, setCloudSession] = useState(readCloudSession);
  const [authCallbackError, setAuthCallbackError] = useState("");
  const [recoverySession, setRecoverySession] = useState(null);
  const [cloudReady, setCloudReady] = useState(!cloudConfigured);
  const [cloudStatus, setCloudStatus] = useState(cloudConfigured ? "Sign in required" : "Local mode · cloud not configured");
  const [networkRevision, setNetworkRevision] = useState(0);
  const [form, setForm] = useState(blank);
  const [view, setView] = useState("observations");
  const [westernGhatsSection, setWesternGhatsSection] = useState("overview");
  const [westernGhatsMenuOpen, setWesternGhatsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [inventoryGroup, setInventoryGroup] = useState("All groups");
  const [inventoryGenus, setInventoryGenus] = useState("All genera");
  const [inventoryIucn, setInventoryIucn] = useState("All IUCN statuses");
  const [inventorySort, setInventorySort] = useState("Scientific name A–Z");
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("All groups");
  const [habitatFilter, setHabitatFilter] = useState("All habitats");
  const [notice, setNotice] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [viewingRecord, setViewingRecord] = useState(null);
  const [draftExists, setDraftExists] = useState(() => { try { return Boolean(localStorage.getItem(DRAFT_KEY)); } catch { return false; } })
  const [speciesQuery, setSpeciesQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const fileRef = useRef(null);
  const backupFileRef = useRef(null);
  const formRef = useRef(form);
  const editingIdRef = useRef(editingId);
  const previousViewRef = useRef(view);
  const settingsBaselineRef = useRef(JSON.stringify(settings));
  const deletedObsRef = useRef(loadIdList(DELETED_OBS_KEY));
  const deletedProjectsRef = useRef(loadIdList(DELETED_PROJECTS_KEY));
  const previousProjectsRef = useRef(projects);
  formRef.current = form;
  editingIdRef.current = editingId;

  useEffect(() => {
    if (!viewingRecord) return undefined;
    const onKeyDown = event => { if (event.key === "Escape") setViewingRecord(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingRecord]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = event => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { setNotice("Could not save settings on this device."); }
    const pageTitles = { observations: "My observations", new: editingId ? "Edit observation" : "Record an observation", inventory: "Species inventory", projects: "Research projects", ethical: "Ethical herping", photography: "Photography for identification", fieldguide: "Field reference", glossary: "Glossary", classification: "Classification", cladogram: "Cladogram", "western-ghats": "Western Ghats Explorer", settings: "Settings" };
    document.title = `${pageTitles[view] || "My observations"} · ${settings.appName || "Herpetoria"}`;
  }, [settings, view, editingId]);

  useEffect(() => {
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); }
    catch { setNotice("Could not save research projects on this device. Export a backup and check available browser storage."); }
  }, [projects]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); }
    catch {
      setNotice("Local storage is nearly full. Export your records and remove large photos before continuing.");
    }
  }, [records]);

  // Consume Supabase email verification / password recovery URL callbacks before routing overwrites the hash.
  useEffect(() => {
    if (!cloudConfigured) return undefined;
    let active = true;
    consumeAuthCallbackFromUrl().then(result => {
      if (!active || !result) return;
      if (result.error) {
        setAuthCallbackError(result.error);
        return;
      }
      if (result.session && result.type === "recovery") {
        setRecoverySession(result.session);
        setCloudSession(null);
        return;
      }
      if (result.session) {
        setAuthCallbackError("");
        setCloudSession(result.session);
        setCloudReady(false);
        setCloudStatus("Email confirmed · loading private workspace…");
        setNotice("Your email is confirmed and you are now signed in.");
      }
    });
    return () => { active = false; };
  }, []);

  // Track project deletions made inside ProjectsWorkspace so cloud sync does not restore them.
  useEffect(() => {
    const currentIds = new Set(projects.map(project => project.id));
    const removedIds = previousProjectsRef.current.map(project => project.id).filter(id => id && !currentIds.has(id));
    if (removedIds.length) {
      deletedProjectsRef.current = [...new Set([...deletedProjectsRef.current, ...removedIds])];
      saveIdList(DELETED_PROJECTS_KEY, deletedProjectsRef.current);
    }
    previousProjectsRef.current = projects;
  }, [projects]);

  // Load the private cloud workspace after authentication. Local and remote records are merged by ID;
  // the most recently edited record wins, avoiding a destructive first-login overwrite.
  useEffect(() => {
    const retryCloudWhenOnline = () => setNetworkRevision(value => value + 1);
    window.addEventListener("online", retryCloudWhenOnline);
    return () => window.removeEventListener("online", retryCloudWhenOnline);
  }, []);

  useEffect(() => {
    if (!cloudConfigured || !cloudSession) return undefined;
    let cancelled = false;
    setCloudReady(false);
    setCloudStatus("Loading private workspace…");
    loadWorkspace(cloudSession).then(({ workspace, session }) => {
      if (cancelled) return;
      if (session?.access_token) setCloudSession(session);
      if (workspace) {
        const deletedObs = new Set(deletedObsRef.current);
        const deletedProjects = new Set(deletedProjectsRef.current);
        setRecords(local => {
          const merged = new Map();
          [...local, ...(workspace.observations || [])].forEach(record => {
            if (!record?.id || deletedObs.has(record.id)) return;
            const previous = merged.get(record.id);
            const recordTime = Date.parse(record.updatedAt || record.createdAt || 0) || 0;
            const previousTime = Date.parse(previous?.updatedAt || previous?.createdAt || 0) || 0;
            if (!previous || recordTime >= previousTime) merged.set(record.id, record);
          });
          return [...merged.values()].sort((a,b) => (Date.parse(b.updatedAt || b.createdAt || 0) || 0) - (Date.parse(a.updatedAt || a.createdAt || 0) || 0));
        });
        setProjects(local => {
          const merged = new Map();
          [...local, ...(workspace.projects || [])].forEach(project => { if (!project?.id || deletedProjects.has(project.id)) return; const previous = merged.get(project.id); if (!previous || (Date.parse(project.updatedAt || project.createdAt || 0) || 0) >= (Date.parse(previous.updatedAt || previous.createdAt || 0) || 0)) merged.set(project.id, project); });
          return [...merged.values()];
        });
        if (workspace.settings && Object.keys(workspace.settings).length) {
          settingsBaselineRef.current = JSON.stringify(workspace.settings);
          setSettings(old => ({ ...old, ...workspace.settings }));
        }
        setCloudStatus("Private workspace loaded · syncing changes automatically");
      } else setCloudStatus("New cloud workspace · syncing this device's existing records");
      setCloudReady(true);
    }).catch(error => { if (!cancelled) { setCloudStatus(`Cloud connection error: ${error.message}`); setNotice(`Could not load your private cloud workspace: ${error.message}`); } });
    return () => { cancelled = true; };
  }, [cloudSession?.access_token]);

  // Debounced private cloud sync. All server-side access is protected by Supabase RLS and private Storage policies.
  useEffect(() => {
    if (!cloudConfigured || !cloudSession || !cloudReady) return undefined;
    const timer = window.setTimeout(async () => {
      try {
        setCloudStatus("Syncing private workspace…");
        const settingsChanged = JSON.stringify(settings) !== settingsBaselineRef.current;
        const pendingDeletedObs = [...deletedObsRef.current];
        const pendingDeletedProjects = [...deletedProjectsRef.current];
        const result = await saveWorkspace(cloudSession, { observations: records, projects, settings }, { settingsChanged, deletedObservationIds: pendingDeletedObs, deletedProjectIds: pendingDeletedProjects });
        if (pendingDeletedObs.length) {
          deletedObsRef.current = deletedObsRef.current.filter(id => !pendingDeletedObs.includes(id));
          saveIdList(DELETED_OBS_KEY, deletedObsRef.current);
        }
        if (pendingDeletedProjects.length) {
          deletedProjectsRef.current = deletedProjectsRef.current.filter(id => !pendingDeletedProjects.includes(id));
          saveIdList(DELETED_PROJECTS_KEY, deletedProjectsRef.current);
        }
        if (result.session?.access_token) setCloudSession(result.session);
        settingsBaselineRef.current = JSON.stringify(result.settings || settings);
        if (JSON.stringify(result.settings || {}) !== JSON.stringify(settings)) setSettings(result.settings || settings);
        setProjects(current => {
          const filteredProjects = (result.projects || []).filter(project => project?.id && !deletedProjectsRef.current.includes(project.id));
          return JSON.stringify(current) === JSON.stringify(filteredProjects) ? current : filteredProjects;
        });
        const localById = new Map(records.map(record => [record.id, record]));
        const remoteWinners = (result.observations || []).filter(record => {
          const local = localById.get(record.id);
          const remoteTime = Date.parse(record.updatedAt || record.createdAt || 0) || 0;
          const localTime = Date.parse(local?.updatedAt || local?.createdAt || 0) || 0;
          return !local || remoteTime > localTime;
        });
        const hydratedWinners = remoteWinners.length ? await hydrateCloudRecords(remoteWinners, result.session || cloudSession) : [];
        const remoteWinnerMap = new Map(hydratedWinners.map(record => [record.id, record]));
        const paths = new Map((result.observations || []).map(record => [record.id, record.photos || []]));
        setRecords(current => {
          let changed = false;
          const nextById = new Map(current.map(record => [record.id, record]));
          for (const incoming of remoteWinnerMap.values()) {
            if (deletedObsRef.current.includes(incoming.id)) continue;
            const previous = nextById.get(incoming.id);
            const incomingTime = Date.parse(incoming.updatedAt || incoming.createdAt || 0) || 0;
            const previousTime = Date.parse(previous?.updatedAt || previous?.createdAt || 0) || 0;
            if (!previous || incomingTime > previousTime) { nextById.set(incoming.id, incoming); changed = true; }
          }
          for (const [id, record] of nextById) {
            const cloudPhotos = paths.get(id);
            if (!cloudPhotos?.length || !record.photos?.length) continue;
            let recordChanged = false;
            const photos = record.photos.map((photo, index) => {
              const storagePath = cloudPhotos[index]?.storagePath;
              if (!storagePath || photo.storagePath === storagePath) return photo;
              recordChanged = true; return { ...photo, storagePath };
            });
            if (recordChanged) { nextById.set(id, { ...record, photos }); changed = true; }
          }
          return changed ? [...nextById.values()] : current;
        });
        setCloudStatus(`Cloud synced · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
      } catch (error) {
        setCloudStatus(`Sync failed: ${error.message}`);
      }
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [records, projects, settings, cloudSession?.access_token, cloudReady, networkRevision]);

  const handleCloudSignOut = async () => {
    if (!window.confirm("Sign out and remove this account's local cache from this browser? Your cloud copy remains, but unsynced edits may be lost. Export a JSON backup first if sync has failed.")) return;
    try { await cloudSignOut(cloudSession); }
    finally {
      setCloudSession(null); setCloudReady(false); setCloudStatus("Signed out");
      setRecords([]); setProjects([]); setSettings(defaultSettings);
      for (const key of [STORAGE_KEY, PROJECTS_KEY, SETTINGS_KEY, DRAFT_KEY, DELETED_OBS_KEY, DELETED_PROJECTS_KEY]) { try { localStorage.removeItem(key); } catch {} }
      deletedObsRef.current = [];
      deletedProjectsRef.current = [];
    }
  };

  // Preserve meaningful form contents when navigating away before the debounce completes.
  useEffect(() => {
    const previousView = previousViewRef.current;
    if (previousView === "new" && view !== "new") {
      const current = formRef.current;
      const meaningful = Boolean(safeText(current.species).trim() || safeText(current.location).trim() || safeText(current.latitude).trim() || safeText(current.longitude).trim() || safeText(current.notes).trim() || (current.photos || []).length || current.photoData);
      if (meaningful) {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...current, photoData: (current.photos || []).length ? undefined : current.photoData, photos: current.photos || [], editingId: editingIdRef.current, status: "Draft", savedAt: new Date().toISOString() }));
          setDraftExists(true);
        } catch { setNotice("Could not preserve the draft while leaving this form. Browser storage may be full."); }
      }
    }
    previousViewRef.current = view;
  }, [view]);

  // Debounced local draft recovery. Does not touch saved observations or overwrite a blank form.
  useEffect(() => {
    if (view !== "new") return undefined;
    const meaningful = Boolean(
      safeText(form.species).trim() || safeText(form.location).trim() || safeText(form.latitude).trim() || safeText(form.longitude).trim() ||
      safeText(form.notes).trim() || form.temperature !== "" || form.humidity !== "" || (form.photos || []).length ||
      form.photoData || (form.habitat && form.habitat !== blank.habitat) || (form.microhabitat && form.microhabitat !== blank.microhabitat)
    );
    if (!meaningful) return undefined;
    const persistDraft = () => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, photoData: (form.photos || []).length ? undefined : form.photoData, photoName: form.photos?.[0]?.name || form.photoName || "", photos: form.photos || [], editingId, status: "Draft", savedAt: new Date().toISOString() }));
      return true;
    };
    const persistOnExit = () => { try { persistDraft(); } catch { /* Browser storage can be full; do not block navigation. */ } };
    const timer = window.setTimeout(() => {
      try {
        persistDraft();
        setDraftExists(true);
      } catch {
        setNotice("Automatic draft recovery could not save more data. Browser storage may be full; remove some photos or export your records.");
      }
    }, 650);
    window.addEventListener("pagehide", persistOnExit);
    window.addEventListener("beforeunload", persistOnExit);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", persistOnExit);
      window.removeEventListener("beforeunload", persistOnExit);
    };
  }, [form, view, editingId]);

  const filtered = useMemo(() => records.filter(r => {
    const q = query.toLowerCase().trim();
    const matchesQuery = !q || [r.species, r.commonName, r.location, r.notes, r.habitat].some(v => safeText(v).toLowerCase().includes(q));
    return matchesQuery && (groupFilter === "All groups" || r.group === groupFilter) &&
      (habitatFilter === "All habitats" || r.habitat === habitatFilter);
  }).sort((a,b) => safeText(b.observedAt).localeCompare(safeText(a.observedAt))), [records, query, groupFilter, habitatFilter]);

  const speciesMatches = useMemo(() => {
    const q = speciesQuery.trim().toLocaleLowerCase();
    if (!q) return [];
    const score = sp => {
      const scientific = safeText(sp.scientificName).toLocaleLowerCase();
      const common = safeText(sp.commonName).toLocaleLowerCase();
      const family = safeText(sp.family).toLocaleLowerCase();
      const genus = safeText(sp.genus || scientific.split(" ")[0]).toLocaleLowerCase();
      if (scientific === q || common === q) return 0;
      if (scientific.startsWith(q) || common.startsWith(q) || genus.startsWith(q)) return 1;
      if (scientific.includes(q) || common.includes(q)) return 2;
      if (family.includes(q) || genus.includes(q)) return 3;
      return 9;
    };
    return speciesChecklist.filter(sp => score(sp) < 9)
      .sort((a, b) => score(a) - score(b) || safeText(a.scientificName).localeCompare(safeText(b.scientificName)))
      .slice(0, 10);
  }, [speciesQuery]);

  const inventoryGenera = useMemo(() => [...new Set(speciesChecklist.map(sp => sp.genus || safeText(sp.scientificName).split(" ")[0]).filter(Boolean))].sort((a,b) => a.localeCompare(b)), []);
  const inventoryIucnStatuses = useMemo(() => [...new Set(speciesChecklist.map(sp => safeText(sp.iucn).trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b)), []);
  const classificationTree = useMemo(() => {
    return ["Amphibian", "Reptile"].map(group => {
      const groupSpecies = speciesChecklist.filter(sp => sp.group === group);
      const categories = [...new Set(groupSpecies.map(getInventoryCategory))].sort((a,b)=>a.localeCompare(b)).map(category => {
        const categorySpecies = groupSpecies.filter(sp => getInventoryCategory(sp) === category);
        const families = [...new Set(categorySpecies.map(sp => safeText(sp.family).replace(/\s*\([^)]*\)$/, "")).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(family => {
          const familySpecies = categorySpecies.filter(sp => safeText(sp.family).replace(/\s*\([^)]*\)$/, "") === family);
          const genera = [...new Set(familySpecies.map(sp => safeText(sp.genus || sp.scientificName.split(" ")[0])).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
          return { family, count: familySpecies.length, genera };
        });
        return { category, count: categorySpecies.length, families };
      });
      return { group, count: groupSpecies.length, categories };
    });
  }, []);
  const inventoryFiltered = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    const rows = speciesChecklist.filter(sp => {
      const scientificName = safeText(sp.scientificName);
      const commonName = safeText(sp.commonName);
      const genus = safeText(sp.genus || scientificName.split(" ")[0]);
      const iucn = safeText(sp.iucn).trim();
      const matchesQuery = !q || scientificName.toLowerCase().includes(q) || commonName.toLowerCase().includes(q) || genus.toLowerCase().includes(q);
      const matchesGroup = inventoryGroup === "All groups" || getInventoryCategory(sp) === inventoryGroup;
      const matchesGenus = inventoryGenus === "All genera" || genus === inventoryGenus;
      const matchesIucn = inventoryIucn === "All IUCN statuses" || (inventoryIucn === "Not recorded" ? !iucn : iucn === inventoryIucn);
      return matchesQuery && matchesGroup && matchesGenus && matchesIucn;
    });
    rows.sort((a,b) => {
      const nameA = safeText(a.scientificName), nameB = safeText(b.scientificName);
      if (inventorySort === "Scientific name Z–A") return nameB.localeCompare(nameA);
      if (inventorySort === "Group A–Z") return getInventoryCategory(a).localeCompare(getInventoryCategory(b)) || nameA.localeCompare(nameB);
      if (inventorySort === "IUCN status") return (safeText(a.iucn) || "zzzz").localeCompare(safeText(b.iucn) || "zzzz") || nameA.localeCompare(nameB);
      return nameA.localeCompare(nameB);
    });
    return rows;
  }, [inventoryQuery, inventoryGroup, inventoryGenus, inventoryIucn, inventorySort]);

  const navigate = nextView => { setView(nextView); setMobileMenuOpen(false); };
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const main = document.querySelector(".main");
    if (main) main.scrollTop = 0;
  }, [view]);
  const routeInitializedRef = useRef(false);
  useEffect(() => {
    const valid = new Set(["observations","new","inventory","projects","ethical","photography","fieldguide","glossary","classification","cladogram","western-ghats","settings"]);
    if (!routeInitializedRef.current) {
      const rawHash = window.location.hash;
      if (/access_token=|refresh_token=|error_description=|type=recovery|type=signup/i.test(rawHash)) return;
      routeInitializedRef.current = true;
      const hashView = rawHash.replace(/^#/, "");
      const initial = valid.has(hashView) ? hashView : (valid.has(window.history.state?.herpetoriaView) ? window.history.state.herpetoriaView : "observations");
      window.history.replaceState({ ...(window.history.state || {}), herpetoriaView: initial }, "", `#${initial}`);
      if (initial !== view) setView(initial);
      return;
    }
    const current = window.history.state?.herpetoriaView;
    if (current !== view) window.history.pushState({ ...(window.history.state || {}), herpetoriaView: view }, "", `#${view}`);
  }, [view]);
  useEffect(() => {
    const valid = new Set(["observations","new","inventory","projects","ethical","photography","fieldguide","glossary","classification","cladogram","western-ghats","settings"]);
    const onPopState = event => { const target = event.state?.herpetoriaView || window.location.hash.replace(/^#/, "") || "observations"; setView(valid.has(target) ? target : "observations"); setMobileMenuOpen(false); };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const restoreBackup = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error("Backup exceeds the 50 MB restore limit.");
      const parsed = parseBackupPayload(await file.text());
      const recordCount = parsed.records.length;
      if (!window.confirm(`Restore ${recordCount} record${recordCount === 1 ? "" : "s"} from this backup? This replaces current observations and, if included, research projects on this browser. The backup may contain exact coordinates, projects and profile settings.`)) return;
      const normalized = normalizeObservationRecords(parsed.records);
      // Roll back both storage keys if either write fails, avoiding a half-applied restore.
      const previousRecords = localStorage.getItem(STORAGE_KEY);
      const previousSettings = localStorage.getItem(SETTINGS_KEY);
      const previousProjects = localStorage.getItem(PROJECTS_KEY);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        if (parsed.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...defaultSettings, ...parsed.settings }));
        if (Array.isArray(parsed.projects)) localStorage.setItem(PROJECTS_KEY, JSON.stringify(parsed.projects));
      } catch (storageError) {
        try { previousRecords == null ? localStorage.removeItem(STORAGE_KEY) : localStorage.setItem(STORAGE_KEY, previousRecords); } catch {}
        try { previousSettings == null ? localStorage.removeItem(SETTINGS_KEY) : localStorage.setItem(SETTINGS_KEY, previousSettings); } catch {}
        try { previousProjects == null ? localStorage.removeItem(PROJECTS_KEY) : localStorage.setItem(PROJECTS_KEY, previousProjects); } catch {}
        throw storageError;
      }
      setRecords(normalized);
      if (parsed.settings) setSettings({ ...defaultSettings, ...parsed.settings });
      if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
      setNotice(`Restored ${recordCount} record${recordCount === 1 ? "" : "s"} from backup${parsed.exportedAt ? ` exported ${parsed.exportedAt}` : ""}.`);
    } catch (error) {
      setNotice(`Backup restore failed: ${error instanceof Error ? error.message : "unknown error"} Current observations were not intentionally replaced.`);
    } finally {
      if (backupFileRef.current) backupFileRef.current.value = "";
    }
  };
  const update = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const chooseSpecies = sp => {
    setForm(old => ({ ...old, species: sp.scientificName, commonName: sp.commonName || "", group: sp.group, lifeStage: sp.group === "Reptile" && old.lifeStage === "Tadpole" ? "Uncertain" : old.lifeStage }));
    setSpeciesQuery(sp.scientificName);
    setSuggestionsOpen(false);
    setNotice(`${sp.scientificName} selected.`);
  };
  const searchPlaces = async () => {
    const q = placeQuery.trim();
    if (!q) { setNotice("Enter a place or locality to search."); return; }
    setSearchingPlaces(true);
    setPlaceResults([]);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(q)}`;
      const response = await fetch(url, { headers: { "Accept": "application/json", "Accept-Language": "en" } });
      if (!response.ok) throw new Error("Place search failed");
      const results = await response.json();
      setPlaceResults(results);
      if (!results.length) setNotice("No matching places found. Try a more specific locality.");
    } catch {
      setNotice("Place search needs an internet connection. You can still use GPS or enter coordinates manually.");
    } finally {
      setSearchingPlaces(false);
    }
  };
  const choosePlace = place => {
    const englishPlaceName = place.display_name || place.name || "";
    const latitude = Number(place.lat);
    const longitude = Number(place.lon);
    setForm(old => ({ ...old, location: englishPlaceName, latitude: Number.isFinite(latitude) ? latitude.toFixed(6) : old.latitude, longitude: Number.isFinite(longitude) ? longitude.toFixed(6) : old.longitude }));
    setPlaceQuery(englishPlaceName);
    setPlaceResults([]);
    setNotice("Place selected; coordinates filled from OpenStreetMap.");
  };
  const locate = () => {
    if (!navigator.geolocation) { setNotice("Geolocation is not available in this browser."); return; }
    setNotice("Requesting location permission…");
    navigator.geolocation.getCurrentPosition(
      p => {
        setForm(old => ({ ...old, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) }));
        setNotice(`Location captured (accuracy ±${Math.round(p.coords.accuracy)} m).`);
      },
      e => setNotice(e.code === 1 ? "Location permission was denied. You can enter coordinates manually." : "Could not get location. Try outdoors or enter coordinates manually."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };
  const choosePhoto = async e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const accepted = [];
    const failures = [];
    let photoGps = null;
    for (const file of files) {
      if (!file.type.startsWith("image/")) { failures.push(`${file.name}: not an image`); continue; }
      if (file.size > 20_000_000) { failures.push(`${file.name}: exceeds 20 MB input limit`); continue; }
      let gps = null;
      let imageReadSuccessfully = false;
      try { gps = await exifr.gps(file); } catch { /* EXIF metadata is optional and may be malformed. */ }
      try {
        const data = await resizeImageForStorage(file);
        accepted.push({ name: file.name, data });
        imageReadSuccessfully = true;
      } catch { failures.push(`${file.name}: could not be read`); }
      if (imageReadSuccessfully && !photoGps && gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude) && gps.latitude >= -90 && gps.latitude <= 90 && gps.longitude >= -180 && gps.longitude <= 180) {
        photoGps = { latitude: gps.latitude, longitude: gps.longitude, name: file.name };
      }
    }
    let photoGpsApplied = false;
    let photoGpsDeclined = false;
    if (photoGps) {
      const hasAnyCoordinates = safeText(form.latitude).trim() !== "" || safeText(form.longitude).trim() !== "";
      const shouldReplace = !hasAnyCoordinates || window.confirm(
        `Photo “${photoGps.name}” contains GPS coordinates (${photoGps.latitude.toFixed(6)}, ${photoGps.longitude.toFixed(6)}).\n\nReplace the coordinates currently entered in this observation? Choose Cancel to keep your existing values.`
      );
      if (shouldReplace) {
        setForm(old => ({ ...old, latitude: photoGps.latitude.toFixed(6), longitude: photoGps.longitude.toFixed(6) }));
        photoGpsApplied = true;
      } else photoGpsDeclined = true;
    }
    if (accepted.length) {
      setForm(old => {
        const previous = old.photos?.length ? old.photos : (old.photoData ? [{ name: old.photoName || "Photograph", data: old.photoData }] : []);
        const photos = [...previous, ...accepted];
        return { ...old, photos, photoName: photos[0]?.name || "", photoData: photos[0]?.data || "" };
      });
      setPhotoPreview(accepted[0].data);
    }
    const messages = [];
    if (accepted.length) messages.push(`${accepted.length} photograph${accepted.length === 1 ? "" : "s"} attached`);
    if (failures.length) messages.push(`Skipped: ${failures.join("; ")}`);
    if (photoGpsApplied) messages.push(safeText(form.latitude).trim() || safeText(form.longitude).trim() ? "Photo GPS coordinates applied after confirmation" : "Photo GPS coordinates added; no coordinates were previously entered");
    else if (photoGpsDeclined) messages.push("Existing coordinates kept; photo GPS coordinates were not applied");
    setNotice(messages.join(". ") || "No photographs were attached.");
    if (fileRef.current) fileRef.current.value = "";
  };
  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, photoData: (form.photos || []).length ? undefined : form.photoData, photoName: form.photos?.[0]?.name || form.photoName || "", photos: form.photos || [], editingId, status: "Draft", savedAt: new Date().toISOString() }));
      setDraftExists(true);
      setNotice("Draft saved on this device. It has not been added to your observation log.");
    } catch {
      setNotice("Could not save the draft. Browser storage may be full; remove some photos or export your records.");
    }
  };
  const resumeDraft = () => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!draft) return;
      setForm({ ...blank, ...draft, photos: Array.isArray(draft.photos) && draft.photos.length ? draft.photos : (draft.photoData ? [{ name: draft.photoName || "Photograph", data: draft.photoData }] : []) });
      setEditingId(draft.editingId || null);
      const photos = draft.photos?.length ? draft.photos : (draft.photoData ? [{ name: draft.photoName || "Photograph", data: draft.photoData }] : []);
      setPhotoPreview(photos[0]?.data || "");
      setSpeciesQuery(draft.species || "");
      setPlaceQuery(draft.location || "");
      setView("new");
      setNotice("Draft restored. Continue editing and save the observation when ready.");
    } catch { setNotice("The saved draft could not be read."); }
  };
  const save = e => {
    e.preventDefault();
    const validationError = validateObservation(form);
    if (validationError) {
      setNotice(validationError);
      if (!safeText(form.species).trim()) document.getElementById("species-name-input")?.focus();
      return;
    }
    const existing = editingId ? records.find(r => r.id === editingId) : null;
    const orphanedEdit = Boolean(editingId && !existing);
    const record = { ...form, projectName: projects.find(project => project.id === form.projectId)?.name || "", observationTimeBasis: "Local wall time; timezone not stored", photoData: undefined, photoName: form.photos?.[0]?.name || form.photoName || "", habitatCode: habitatCodes[form.habitat] || "", microhabitatCode: microhabitatCodes[form.microhabitat] || "", schemaVersion: 2, status: "Saved", photoNames: (form.photos || (form.photoData ? [{ name: form.photoName }] : [])).map(p => p.name).join("; "), group: form.group || "Unclassified", id: editingId || crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, count: Math.max(1, Number(form.count) || 1), createdAt: existing ? (existing.createdAt || null) : new Date().toISOString(), updatedAt: new Date().toISOString() };
    try {
      const next = existing ? records.map(r => r.id === existing.id ? record : r) : [record, ...records];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setRecords(next);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setDraftExists(false);
      setEditingId(null);
      setForm({ ...blank, observedAt: localDateTimeValue() });
      setPhotoPreview("");
      setSpeciesQuery("");
      setPlaceQuery("");
      setPlaceResults([]);
      if (fileRef.current) fileRef.current.value = "";
      setView("observations");
      setNotice(orphanedEdit ? "The original record was no longer present, so the recovered draft was saved as a new observation." : existing ? "Observation changes saved on this device." : "Observation saved on this device.");
    } catch {
      setNotice("Could not save this record. Storage may be full; export your records and try without a photo.");
    }
  };
  const editRecord = record => {
    const photos = record.photos?.length ? record.photos : (record.photoData ? [{ name: record.photoName || "Photograph", data: record.photoData }] : []);
    setEditingId(record.id);
    setForm({ ...blank, ...record, photos, visibility: record.visibility || "Private" });
    setSpeciesQuery(record.species || "");
    setPlaceQuery(record.location || "");
    setPhotoPreview(photos[0]?.data || "");
    setSuggestionsOpen(false);
    setView("new");
    setNotice(`Editing ${record.species || "observation"}. Save changes when finished.`);
  };
  const remove = id => {
    if (!window.confirm("Delete this observation? This cannot be undone.")) return;
    deletedObsRef.current = [...new Set([...deletedObsRef.current, id])];
    saveIdList(DELETED_OBS_KEY, deletedObsRef.current);
    setRecords(old => old.filter(r => r.id !== id));
    if (editingId === id) setEditingId(null);
    setNotice("Observation deleted.");
  };
  const resetForm = () => {
    const hasUnsavedContent = Boolean(safeText(form.species).trim() || safeText(form.notes).trim() || safeText(form.location).trim() || safeText(form.latitude).trim() || safeText(form.longitude).trim() || (form.photos || []).length || form.photoData);
    if (hasUnsavedContent && !window.confirm("Clear the current form? The current contents will be kept as a recoverable draft.")) return;
    if (hasUnsavedContent) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, photoData: (form.photos || []).length ? undefined : form.photoData, photos: form.photos || [], editingId, status: "Draft", savedAt: new Date().toISOString() }));
        setDraftExists(true);
      } catch { setNotice("Could not preserve the draft before clearing the form. Browser storage may be full."); return; }
    }
    setEditingId(null);
    setForm({ ...blank, observedAt: localDateTimeValue() });
    setPhotoPreview("");
    setSpeciesQuery("");
    setPlaceQuery("");
    setPlaceResults([]);
    setSuggestionsOpen(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  if (import.meta.env.PROD && !cloudConfigured) return <CloudSetupRequired />;
  if (cloudConfigured && !cloudSession) return <CloudAccess initialError={authCallbackError} recoverySession={recoverySession} onRecoveryComplete={session => { setRecoverySession(null); setAuthCallbackError(""); setCloudSession(session); setCloudReady(false); setCloudStatus("Password updated · connecting to workspace…"); setNotice("Your password has been updated."); }} onAuthenticated={session => { setAuthCallbackError(""); setRecoverySession(null); setCloudSession(session); setCloudReady(false); setCloudStatus("Connecting to private workspace…"); }} />;
  if (cloudConfigured && cloudSession && !cloudReady && cloudStatus.startsWith("Cloud connection error:")) return <main className="cloud-access-page"><section className="cloud-access-card"><img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo"/><div className="cloud-access-kicker"><Cloud size={15}/> PRIVATE WORKSPACE</div><h1>Could not connect</h1><p className="cloud-access-intro">{cloudStatus}</p><div className="cloud-security-note"><ShieldAlert size={18}/><span>Your local cache has not been replaced. Check your connection and Supabase configuration, then try again.</span></div><div className="settings-actions" style={{marginTop:18}}><button className="button secondary" onClick={() => window.location.reload()}>Try again</button><button className="button secondary" onClick={() => { setCloudReady(true); setCloudStatus("Offline cache · changes will sync when connection returns"); }}>Continue with local cache</button><button className="button primary" onClick={handleCloudSignOut}>Sign out</button></div></section></main>;
  if (cloudConfigured && cloudSession && !cloudReady) return <main className="cloud-access-page"><section className="cloud-access-card"><img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo"/><div className="cloud-access-kicker"><Cloud size={15}/> PRIVATE WORKSPACE</div><h1>Opening Herpetoria</h1><p className="cloud-access-intro">{cloudStatus}</p><div className="cloud-loading-line"/></section></main>;

  return (
    <div className={`app-shell ${settings.compactMode ? "compact-mode" : ""}`} style={{ "--green": settings.accent, "--green2": settings.accent }}>
      {mobileMenuOpen && <button className="mobile-nav-backdrop" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`} aria-label="Main navigation">
        <div className="brand"><img className="brand-logo" src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria logo"/><div className="brand-copy"><div className="brand-name">{settings.appName || "Herpetoria"}</div><div className="brand-sub">{settings.caption || "Explore. Observe. Document."}</div></div><button className="drawer-close" type="button" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X size={19}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <button className={`nav-item ${view === "observations" ? "active" : ""}`} aria-current={view === "observations" ? "page" : undefined} onClick={() => navigate("observations")}><ClipboardList size={18}/> My observations <span className="nav-count">{records.length}</span></button>
        <button className={`nav-item ${view === "new" ? "active" : ""}`} aria-current={view === "new" ? "page" : undefined} onClick={() => { resetForm(); navigate("new"); }}><Plus size={18}/> Add observation</button>
        <button className={`nav-item ${view === "projects" ? "active" : ""}`} aria-current={view === "projects" ? "page" : undefined} onClick={() => navigate("projects")}><FolderKanban size={18}/> Research projects <span className="nav-count">{projects.length}</span></button>
        <button className={`nav-item ${view === "inventory" ? "active" : ""}`} aria-current={view === "inventory" ? "page" : undefined} onClick={() => { navigate("inventory"); setNotice(""); }}><BookOpen size={18}/> Species inventory <span className="nav-count">{speciesChecklist.length}</span></button>
        <div className="workspace-label nav-section-label">FIELD RESOURCES</div>
        <button className={`nav-item ${view === "ethical" ? "active" : ""}`} aria-current={view === "ethical" ? "page" : undefined} onClick={() => navigate("ethical")}><ShieldCheck size={18}/> Ethical herping</button>
        <button className={`nav-item ${view === "photography" ? "active" : ""}`} aria-current={view === "photography" ? "page" : undefined} onClick={() => navigate("photography")}><CameraIcon size={18}/> Photography for ID</button>
        <button className={`nav-item ${view === "fieldguide" ? "active" : ""}`} aria-current={view === "fieldguide" ? "page" : undefined} onClick={() => navigate("fieldguide")}><BookMarked size={18}/> Field reference</button>
        <button className={`nav-item ${view === "glossary" ? "active" : ""}`} aria-current={view === "glossary" ? "page" : undefined} onClick={() => navigate("glossary")}><BookOpen size={18}/> Glossary</button>
        <button className={`nav-item ${view === "classification" ? "active" : ""}`} aria-current={view === "classification" ? "page" : undefined} onClick={() => navigate("classification")}><GitBranch size={18}/> Classification</button>
        <button className={`nav-item ${view === "cladogram" ? "active" : ""}`} aria-current={view === "cladogram" ? "page" : undefined} onClick={() => navigate("cladogram")}><GitBranch size={18}/> Cladogram</button>
        <button className={`nav-item ${view === "western-ghats" ? "active" : ""}`} aria-expanded={westernGhatsMenuOpen} onClick={() => { setWesternGhatsMenuOpen(v => !v); setWesternGhatsSection("overview"); navigate("western-ghats"); }}><Mountain size={18}/> Western Ghats <ChevronDown size={15} className={`wg-nav-chevron ${westernGhatsMenuOpen ? "open" : ""}`}/></button>
        {westernGhatsMenuOpen && <div className="wg-sidebar-submenu">{[["overview","Overview"],["regions","Mountain regions"],["peaks","Peaks & ranges"],["gaps","Gaps & passes"],["habitats","Habitats"],["forest-types","Forest types"],["geology","Geology & landforms"],["watersheds","Rivers & watersheds"],["biogeography","Herpetofaunal biogeography"],["protected-areas","Protected areas"]].map(([id,label])=><button type="button" key={id} className={`wg-subnav-item ${view === "western-ghats" && westernGhatsSection === id ? "active" : ""}`} onClick={() => { setWesternGhatsSection(id); navigate("western-ghats"); }}>{label}</button>)}</div>}
        <div className="workspace-label nav-section-label">ACCOUNT</div>
        <button className={`nav-item ${view === "settings" ? "active" : ""}`} aria-current={view === "settings" ? "page" : undefined} onClick={() => navigate("settings")}><SettingsIcon size={18}/> Settings</button>
        <div className="sidebar-bottom"><div className="local-badge"><span className="status-dot"/> {cloudConfigured && cloudSession ? "Private cloud account" : "Saved locally"}</div><p>{cloudConfigured && cloudSession ? cloudStatus : "This browser stores your local journal. Configure cloud sync for cross-device access."}</p>{cloudConfigured && cloudSession && <button type="button" className="text-button cloud-signout-link" onClick={handleCloudSignOut}><LogOut size={14}/> Sign out</button>}<div className="version">HERPETORIA · FIELD JOURNAL</div></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand"><button className="mobile-menu-button" aria-label="Open navigation" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)}><Menu size={20}/></button><img className="mobile-logo" src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt=""/><span>{settings.appName || "Herpetoria"}</span></div>
          <div className="breadcrumb">Workspace <span>/</span> {({new:"New observation", inventory:"Species inventory", projects:"Research projects", ethical:"Ethical herping", photography:"Photography for ID", fieldguide:"Field reference", glossary:"Glossary", classification:"Classification", cladogram:"Cladogram", "western-ghats":"Western Ghats", settings:"Settings"})[view] || "My observations"}</div>
          <div className="topbar-right"><span className="local-pill"><span className="status-dot"/> {cloudConfigured && cloudSession ? cloudStatus : "Local mode"}</span><button className="avatar avatar-button" aria-label="Open settings" onClick={() => navigate("settings")}>{(settings.profileName || settings.appName || "H").trim().slice(0,1).toUpperCase()}</button></div>
        </header>

        <div className="content">
          {notice && <div className="notice" role="status"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={16}/></button></div>}
          {view === "new" ? (
            <>
              <div className="page-heading"><div><div className="eyebrow">FIELD NOTE · {editingId ? "EDIT RECORD" : "NEW RECORD"}</div><h1>{editingId ? "Edit observation" : "Record an observation"}</h1><p>{editingId ? "Update this record and save your changes." : "Capture the details while they're fresh. Required fields are marked."}</p></div><button className="button secondary hide-small" onClick={() => { setView("observations"); setNotice(""); }}><X size={16}/> Cancel</button></div>
              <form className="form-card" onSubmit={save}>
                <section className="form-section">
                  <div className="section-heading"><span className="section-icon"><Leaf size={18}/></span><div><h2>Species identification</h2><p>Record what you observed, even if identification is uncertain.</p></div></div>
                  <div className="field-grid">
                    <div className="field field-full species-search-field">
                      <label htmlFor="species-name-input">Species name <b>*</b></label>
                      <input id="species-name-input" role="combobox" aria-autocomplete="list" aria-expanded={Boolean(suggestionsOpen && speciesQuery.trim())} aria-controls="species-suggestion-list" aria-activedescendant={activeSuggestionIndex >= 0 && speciesMatches[activeSuggestionIndex] ? `species-option-${activeSuggestionIndex}` : undefined} onKeyDown={e => { if (!suggestionsOpen || !speciesQuery.trim()) return; if (e.key === "ArrowDown") { e.preventDefault(); setActiveSuggestionIndex(i => Math.min(i + 1, speciesMatches.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setActiveSuggestionIndex(i => Math.max(i - 1, 0)); } else if (e.key === "Enter" && activeSuggestionIndex >= 0 && speciesMatches[activeSuggestionIndex]) { e.preventDefault(); chooseSpecies(speciesMatches[activeSuggestionIndex]); } else if (e.key === "Escape") { setSuggestionsOpen(false); setActiveSuggestionIndex(-1); } }} required autoComplete="off" value={speciesQuery} onFocus={() => setSuggestionsOpen(true)} onChange={e => { setSpeciesQuery(e.target.value); setActiveSuggestionIndex(-1); update("species", e.target.value); update("commonName", ""); update("group", ""); setSuggestionsOpen(true); }} placeholder="Type a scientific or common name, e.g. mic…"/>
                      {suggestionsOpen && speciesQuery.trim() && <div className="suggestion-list" id="species-suggestion-list" role="listbox" aria-label="Species suggestions">
                        {speciesMatches.map((sp, i) => <button type="button" role="option" aria-selected={activeSuggestionIndex === i} id={`species-option-${i}`} className={`suggestion-item ${activeSuggestionIndex === i ? "active" : ""}`} key={`${sp.scientificName}-${i}`} onMouseEnter={() => setActiveSuggestionIndex(i)} onClick={() => chooseSpecies(sp)}>
                          <em className="suggestion-name">{sp.scientificName}</em>
                          <span className="suggestion-meta">{sp.commonName ? safeText(sp.commonName) : "Common name not recorded"} · {sp.group || "Group not recorded"}</span>
                          <span className="suggestion-meta">{sp.family || "Family not recorded"}{sp.iucn ? ` · IUCN: ${sp.iucn}` : " · IUCN status not recorded"}</span>
                        </button>)}
                        {!speciesMatches.length && <div className="suggestion-empty">No checklist match. You can save the typed name as unclassified.</div>}
                      </div>}
                      <small className="field-help">{form.group ? `Taxonomic group inferred from checklist: ${form.group}.` : "Choose a checklist suggestion to fill the taxonomic group automatically. Names not in the checklist can still be saved as unclassified."}</small>
                    </div>
                    <label className="field"><span>Number of individuals <b>*</b></span><input type="number" min="1" step="1" required value={form.count} onChange={e => update("count",e.target.value)}/></label>
                    <ChoiceSelect label="Life stage" value={form.lifeStage || "Uncertain"} options={lifeStages} disabledOptions={form.group === "Reptile" ? ["Tadpole"] : []} onChange={v => update("lifeStage",v)}/>
                    <ChoiceSelect label="Identification confidence" value={form.confidence || "Probable"} options={["Certain","Probable","Uncertain","Unidentified"]} onChange={v => update("confidence",v)}/>
                  </div>
                </section>
                <section className="form-section">
                  <div className="section-heading"><span className="section-icon"><Compass size={18}/></span><div><h2>When and where</h2><p>Search and choose a place, like a nature-observation platform, or record GPS coordinates in the field.</p></div></div>
                  <div className="place-search">
                    <label className="field"><span>Location / place</span><div className="place-search-controls"><input value={placeQuery} onChange={e => setPlaceQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); searchPlaces(); } }} placeholder="e.g. Marudhamalai foothills, Coimbatore"/><button type="button" className="button secondary" onClick={searchPlaces} disabled={searchingPlaces}><Search size={15}/>{searchingPlaces ? "Searching…" : "Find place"}</button></div></label>
                    {placeResults.length > 0 && <div className="place-results">{placeResults.map((p,i) => <button type="button" key={`${p.place_id}-${i}`} onClick={() => choosePlace(p)}>{p.display_name}<small>{Number(p.lat).toFixed(5)}, {Number(p.lon).toFixed(5)}</small></button>)}</div>}
                    <small className="field-help">Search suggestions use OpenStreetMap. Choose the most specific site you can identify, then review the coordinates and privacy below.</small>
                  </div>
                  <div className="field-grid">
                    <label className="field"><span>Observation date and local time <b>*</b></span><input type="datetime-local" required value={form.observedAt} onChange={e => update("observedAt",e.target.value)}/></label>
                    <label className="field"><span>Locality / site name</span><input value={form.location} onChange={e => update("location",e.target.value)} placeholder="e.g. Marudhamalai foothills"/></label>
                    <label className="field"><span>Latitude</span><input type="number" step="any" min="-90" max="90" inputMode="decimal" value={form.latitude} onChange={e => update("latitude",e.target.value)} placeholder="e.g. 11.024932"/></label>
                    <label className="field"><span>Longitude</span><input type="number" step="any" min="-180" max="180" inputMode="decimal" value={form.longitude} onChange={e => update("longitude",e.target.value)} placeholder="e.g. 76.530220"/></label>
                  </div>
                  <div className="field-grid project-assignment-grid"><ChoiceSelect label="Research project (optional)" value={form.projectId || ""} options={["", ...projects.map(project => project.id)]} optionLabels={Object.fromEntries([["", "No project assigned"], ...projects.map(project => [project.id, project.name])])} onChange={v => update("projectId", v)} /></div>
                  <div className="location-actions"><button type="button" className="button secondary location-button" onClick={locate}><MapPin size={17}/> Use my current location</button><span className="location-tip">Coordinates are stored separately from the place name.</span></div>
                  <div className="field-grid location-privacy-grid"><div className="field field-full"><ChoiceChips label="Location privacy" value={form.geoPrivacy || "Private"} options={["Open","Obscured","Private"]} onChange={v => update("geoPrivacy",v)} icon={ShieldAlert}/><small>Open = exact coordinates in CSV; Obscured = coordinates rounded to two decimal places in CSV; Private = coordinates omitted from CSV. JSON backups preserve exact coordinates for restoration.</small></div></div>
                  <div className="privacy-note"><ShieldAlert size={16}/><span>{cloudConfigured && cloudSession ? "Your records sync privately to your signed-in account. " : "Herpetoria is currently local-only. "}CSV exports follow the selected privacy setting (Open = exact, Obscured = rounded, Private = coordinates omitted). JSON backups retain exact coordinates for restoration; keep backup files private.</span></div>
                </section>
                <section className="form-section">
                  <div className="section-heading"><span className="section-icon"><MapPin size={18}/></span><div><h2>Habitat and behaviour</h2><p>Use consistent categories to support ecological analysis later.</p></div></div>
                  <div className="field-grid">
                    <ChoiceSelect label="Habitat" value={form.habitat || habitats[0]} options={habitats} onChange={v => update("habitat",v)}/>
                    <ChoiceSelect label="Microhabitat" value={form.microhabitat || microhabitats[0]} options={microhabitats} codes={microhabitatShortCodes} onChange={v => update("microhabitat",v)}/>
                    <ChoiceSelect label="Behaviour / activity" value={form.behaviour || "Not recorded"} options={behaviourOptions} codes={behaviourShortCodes} onChange={v => update("behaviour",v)}/>
                    <ChoiceSelect label="Weather at the observation site" value={form.weather || "Not recorded"} options={weatherOptions} onChange={v => update("weather",v)}/>
                    <label className="field"><span>Air temperature (°C) · optional</span><input type="number" min="-10" max="60" step="0.1" value={form.temperature || ""} onChange={e => update("temperature",e.target.value)} placeholder="Only if measured"/></label>
                    <label className="field"><span>Relative humidity (%) · optional</span><input type="number" min="0" max="100" step="1" value={form.humidity || ""} onChange={e => update("humidity",e.target.value)} placeholder="0–100, only if measured"/></label>
                    <label className="field field-full"><span>Field notes</span><textarea rows="3" value={form.notes} onChange={e => update("notes",e.target.value)} placeholder="Substrate, temperature, associated species, identification notes…"/></label>
                  </div>
                </section>
                <section className="form-section">
                  <div className="section-heading"><span className="section-icon"><Camera size={18}/></span><div><h2>Photographic evidence</h2><p>Attach multiple photographs (each up to 1.5 MB in this prototype).</p></div></div>
                  <input ref={fileRef} type="file" accept="image/*" multiple onChange={choosePhoto} className="file-input"/>
                  <button type="button" className="upload-box" onClick={() => fileRef.current?.click()}><span className="upload-icon"><Upload size={20}/></span><strong>Add photographs</strong><span>Choose one or more images from your device</span></button>
                  {(form.photos || (form.photoData ? [{ name: form.photoName, data: form.photoData }] : [])).length > 0 && <div className="photo-grid">{(form.photos || (form.photoData ? [{ name: form.photoName, data: form.photoData }] : [])).map((photo, index) => <div className="photo-preview" key={`${photo.name}-${index}`}><img src={photo.data} alt={`Observation evidence ${index + 1}`} onError={e => { e.currentTarget.hidden = true; setNotice(`Could not preview ${photo.name || "a saved image"}. The stored image data may be invalid.`); }}/><div><strong>{photo.name}</strong><button className="text-button" type="button" onClick={() => { const photos = (form.photos || []).filter((_, i) => i !== index); update("photos", photos); update("photoName", photos[0]?.name || ""); update("photoData", photos[0]?.data || ""); setPhotoPreview(photos[0]?.data || ""); }}>Remove</button></div></div>)}</div>}
                  <div className="field-grid"><div className="field field-full"><ChoiceChips label="Observation visibility" value={form.visibility || "Private"} options={["Private","Community-only","Public"]} onChange={v => update("visibility",v)} icon={ShieldCheck}/><small>This is a saved preference only; records are not shared online in this local prototype.</small></div><label className="field field-full checkbox-field"><input type="checkbox" checked={Boolean(form.askForId)} onChange={e => update("askForId",e.target.checked)}/><span><strong>Ask for ID</strong><small>Mark this observation as needing identification help.</small></span></label></div>
                </section>
                <div className="form-footer"><span className="required-hint"><b>*</b> Required fields</span><div className="footer-actions"><button type="button" className="button secondary" onClick={resetForm}>Clear form</button><button type="button" className="button secondary" onClick={saveDraft}>Save draft</button><button type="submit" className="button primary"><Check size={17}/> {editingId ? "Save changes" : "Save observation"}</button></div></div>
              </form>
            </>
          ) : view === "inventory" ? (
            <>
              <div className="page-heading"><div><div className="eyebrow">REFERENCE CATALOGUE · SAMPLE INVENTORY</div><h1>Species inventory</h1><p>A searchable reference catalogue of amphibian and reptile species.</p></div><button className="button secondary" onClick={() => setView("observations")}>Back to observations</button></div>
              <div className="stats-grid inventory-stats">
                <div className="stat-card"><div className="stat-label">TOTAL SPECIES <BookOpen size={17}/></div><div className="stat-number">{speciesChecklist.length}</div><div className="stat-foot">Species currently listed</div></div>
                <div className="stat-card"><div className="stat-label">AMPHIBIANS <span>🐸</span></div><div className="stat-number">{speciesChecklist.filter(sp=>sp.group === "Amphibian").length}</div><div className="stat-foot">Caecilians, frogs and toads</div></div>
                <div className="stat-card"><div className="stat-label">REPTILES <span>🐍</span></div><div className="stat-number">{speciesChecklist.filter(sp=>sp.group === "Reptile").length}</div><div className="stat-foot">Geckos, skinks, lizards and snakes</div></div>
              </div>
              <div className="inventory-filters">
                <div className="search-wrap"><Search size={17}/><input value={inventoryQuery} onChange={e=>setInventoryQuery(e.target.value)} placeholder="Search species, common name or genus…"/></div>
                <div className="filter-wrap"><FilterSelect label="Filter by group" value={inventoryGroup} options={["All groups", ...inventoryCategories]} onChange={setInventoryGroup}/></div>
                <div className="filter-wrap"><FilterSelect label="Filter by genus" value={inventoryGenus} options={["All genera", ...inventoryGenera]} onChange={setInventoryGenus}/></div>
                <div className="filter-wrap"><FilterSelect label="Filter by IUCN status" value={inventoryIucn} options={["All IUCN statuses", ...inventoryIucnStatuses, "Not recorded"]} onChange={setInventoryIucn}/></div>
                <div className="filter-wrap"><FilterSelect label="Sort inventory" value={inventorySort} options={["Scientific name A–Z", "Scientific name Z–A", "Group A–Z", "IUCN status"]} onChange={setInventorySort}/></div>
                <button className="button secondary inventory-reset" onClick={() => {setInventoryQuery("");setInventoryGroup("All groups");setInventoryGenus("All genera");setInventoryIucn("All IUCN statuses");setInventorySort("Scientific name A–Z");}}>Reset filters</button>
              </div>
              <div className="table-card">
                <div className="table-header"><div><h2>{inventoryGroup === "All groups" ? "Species catalogue" : `${inventoryIcon(inventoryGroup)} ${inventoryGroup}`}</h2><p>{inventoryFiltered.length} species shown · sorted by {inventorySort.replace("Scientific name ", "scientific name ")}</p></div><span className="table-tag">Reference inventory</span></div>
                {inventoryFiltered.length > 0 ? <div className="inventory-table-wrap"><table className="inventory-table"><thead><tr><th>S. No.</th><th>Scientific name</th><th>Common name</th><th>Group</th><th>IUCN</th></tr></thead><tbody>
                  {inventoryFiltered.slice(0,500).map((sp,i)=>{ const category = getInventoryCategory(sp); const serial = speciesChecklist.findIndex(item => item.taxonId === sp.taxonId) + 1; return <tr key={`${sp.scientificName}-${i}`}><td className="inventory-serial">{serial}</td><td><em>{sp.scientificName}</em></td><td>{safeText(sp.commonName)}</td><td><span className={`inventory-category ${safeText(sp.group || "unclassified").toLowerCase()}`}>{inventoryIcon(category)} {category}</span></td><td>{sp.iucn || "-"}</td></tr>; })}
                </tbody></table></div> : <div className="empty-state inventory-empty"><div className="empty-icon"><BookOpen size={24}/></div><h3>{inventoryGroup === "Turtles & tortoises" ? "Turtle and tortoise records coming later" : "No species found"}</h3><p>{inventoryGroup === "Turtles & tortoises" ? "This section is ready for the information you will provide later." : "Try another search or adjust the filters."}</p></div>}
                {inventoryFiltered.length > 500 && <div className="table-bottom">Showing the first 500 matches. Narrow your search to view specific entries.</div>}
              </div>
              <div className="prototype-note"><CircleHelp size={17}/><div><strong>About this inventory</strong><p>The catalogue uses the supplied checklist. A dash (-) means the common name or IUCN category was not provided in that checklist. An asterisk used in the checklist marks India-endemic entries; it is not an IUCN category. IUCN statuses have not been independently verified.</p></div></div>
            </>
          ) : view === "projects" ? (<ProjectsWorkspace projects={projects} onChange={setProjects} records={records} onRecordsChange={setRecords} />
          ) : view === "ethical" ? (<EthicalResource />
          ) : view === "photography" ? (<PhotographyResource />
          ) : view === "fieldguide" ? (<FieldReference />
          ) : view === "glossary" ? (<Glossary />
          ) : view === "classification" ? (
            <>
              <div className="page-heading"><div><div className="eyebrow">TAXONOMY EXPLORER</div><h1>Amphibian and reptile classification</h1><p>A simplified, expandable-style overview of groups represented in the current checklist.</p></div></div>
              <div className="classification-roots">
                {classificationTree.map((node) => <section className={`clade-root ${node.group.toLowerCase()}`} key={node.group}>
                  <div className="clade-root-heading"><span className="clade-emoji">{node.group === "Amphibian" ? "🐸" : "🐍"}</span><div><h2>{node.group}</h2><p>{node.count} checklist entries</p></div></div>
                  <div className="clade-branches">{node.categories.map(cat => <details className="clade-category" key={cat.category} open><summary><span>{cat.category}</span><small>{cat.count} species</small></summary>
                    <div className="clade-family-list">{cat.families.length ? cat.families.map(fam => <details className="clade-family" key={fam.family}><summary><span>{fam.family}</span><small>{fam.count} species · {fam.genera.length} genera</small></summary><div className="clade-genera">{fam.genera.map(genus => <span key={genus}><em>{genus}</em></span>)}</div></details>) : <p className="clade-note">Family information is not available for these entries yet.</p>}</div>
                  </details>)}</div>
                </section>)}
              </div>
              <div className="prototype-note"><CircleHelp size={17}/><div><strong>How to read this view</strong><p>This is a navigation aid based on the checklist’s available group, family and genus fields, not a phylogenetic tree. Branch positions do not represent evolutionary relationships. Family assignments and taxonomic validity should be verified before scientific use.</p></div></div>
            </>
          ) : view === "cladogram" ? (<Cladogram />
          ) : view === "western-ghats" ? (<WesternGhats activeSection={westernGhatsSection} onSectionChange={setWesternGhatsSection} />
          ) : view === "settings" ? (
            <>
              <div className="page-heading"><div><div className="eyebrow">PERSONALISE YOUR FIELD JOURNAL</div><h1>Settings</h1><p>Manage your profile, app appearance, backups and private cloud account.</p></div><button className="button primary" onClick={() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); setNotice("Settings saved on this device."); } catch { setNotice("Settings could not be saved."); } }}><Save size={16}/> Save settings</button></div>
              {cloudConfigured && cloudSession && <section className="settings-card cloud-account-card"><div className="settings-card-heading"><span className="settings-icon"><Cloud size={19}/></span><div><h2>Private cloud account</h2><p>{cloudSession.user?.email || "Signed in"} · {cloudStatus}</p></div><button type="button" className="button secondary" onClick={handleCloudSignOut}><LogOut size={15}/> Sign out</button></div><div className="settings-hint"><LockKeyhole size={16}/><span>Observations, exact coordinates, projects, settings and photos sync to your private account. Keep exporting JSON backups, especially before field trips.</span></div></section>}
              <div className="settings-layout">
                <section className="settings-card"><div className="settings-card-heading"><span className="settings-icon"><UserRound size={19}/></span><div><h2>Profile</h2><p>Profile details for your field journal. In cloud mode, settings sync with your private account.</p></div></div>
                  <div className="field-grid"><label className="field"><span>Display name</span><input value={settings.profileName} onChange={e => setSettings(old => ({...old, profileName:e.target.value}))} placeholder="Your name"/></label><label className="field"><span>Role</span><input value={settings.role} onChange={e => setSettings(old => ({...old, role:e.target.value}))} placeholder="e.g. Wildlife ecologist"/></label><label className="field field-full"><span>Organisation / project (optional)</span><input value={settings.organisation} onChange={e => setSettings(old => ({...old, organisation:e.target.value}))} placeholder="Institution, project or field team"/></label></div>
                </section>
                <section className="settings-card"><div className="settings-card-heading"><span className="settings-icon"><Palette size={19}/></span><div><h2>Appearance</h2><p>Change the app title, caption and accent colour without editing source code.</p></div></div>
                  <div className="field-grid"><label className="field"><span>App name</span><input maxLength="32" value={settings.appName} onChange={e => setSettings(old => ({...old, appName:e.target.value}))} placeholder="Herpetoria"/></label><label className="field"><span>Caption</span><input maxLength="64" value={settings.caption} onChange={e => setSettings(old => ({...old, caption:e.target.value}))} placeholder="Explore. Observe. Document."/></label><div className="field field-full"><span>Accent colour</span><div className="theme-swatches">{[{label:"Forest",value:"#174b3e"},{label:"Fern",value:"#39734f"},{label:"Moss",value:"#65723b"},{label:"Ocean",value:"#285c70"},{label:"Plum",value:"#65456e"}].map(c => <button type="button" key={c.value} className={`theme-swatch ${settings.accent === c.value ? "selected" : ""}`} onClick={() => setSettings(old => ({...old,accent:c.value}))} aria-pressed={settings.accent === c.value}><span style={{background:c.value}}/>{c.label}</button>)}</div></div><label className="field field-full checkbox-field"><input type="checkbox" checked={Boolean(settings.compactMode)} onChange={e => setSettings(old => ({...old,compactMode:e.target.checked}))}/><span><strong>Compact interface</strong><small>Reduce spacing to show more field information on screen.</small></span></label></div>
                </section>
                <section className="settings-card developer-settings"><div className="settings-card-heading"><span className="settings-icon"><SlidersHorizontal size={19}/></span><div><h2>Developer settings</h2><p>UI-level controls for configuring this prototype. These do not edit application source code.</p></div></div>
                  <div className="developer-preview"><div><span className="preview-kicker">LIVE PREVIEW</span><h3>{settings.appName || "Herpetoria"}</h3><p>{settings.caption || "Explore. Observe. Document."}</p></div><span className="preview-mark" style={{background:settings.accent}}><Activity size={22}/></span></div>
                  <div className="settings-hint"><ShieldAlert size={16}/><span>In local mode, settings stay in this browser. In cloud mode, settings sync to your private account. Back up records separately.</span></div>
                  <div className="backup-tools"><div><strong>Local backup and restore</strong><p>JSON backups preserve photographs, exact coordinates, research projects and settings. Keep them private. CSV exports apply each record’s location-privacy setting.</p></div><div className="settings-actions"><button type="button" className="button secondary" onClick={() => downloadJsonBackup(records, settings, projects)}><Download size={15}/> Export JSON backup</button><button type="button" className="button secondary" onClick={() => backupFileRef.current?.click()}><Upload size={15}/> Restore JSON backup</button><input ref={backupFileRef} type="file" accept="application/json,.json" className="file-input" onChange={restoreBackup} aria-label="Choose a Herpetoria JSON backup"/></div></div>
                  <div className="settings-actions"><button className="button secondary" onClick={() => { setSettings(defaultSettings); setNotice("Appearance and profile settings reset to defaults."); }}>Reset settings</button><button className="button primary" onClick={() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); setNotice("Settings saved on this device."); } catch { setNotice("Settings could not be saved."); } }}><Save size={16}/> Save settings</button></div>
                </section>
              </div>
            </>
          ) : (
            <>
              <div className="page-heading"><div><div className="eyebrow">YOUR FIELD JOURNAL</div><h1>My observations</h1><p>A personal log of your amphibian and reptile records.</p>{draftExists && <button type="button" className="text-button" onClick={resumeDraft}>Resume saved draft</button>}</div><button className="button primary" onClick={() => {resetForm();setView("new");setNotice("");}}><Plus size={17}/> Add observation</button></div>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-label">TOTAL RECORDS <ClipboardList size={17}/></div><div className="stat-number">{records.length}</div><div className="stat-foot">Saved on this device</div></div>
                <div className="stat-card"><div className="stat-label">AMPHIBIANS <span>🐸</span></div><div className="stat-number">{records.filter(r=>r.group==="Amphibian").length}</div><div className="stat-foot">Observation records</div></div>
                <div className="stat-card"><div className="stat-label">REPTILES <span>🐍</span></div><div className="stat-number">{records.filter(r=>r.group==="Reptile").length}</div><div className="stat-foot">Observation records</div></div>
                <div className="stat-card"><div className="stat-label">SITES <MapPin size={17}/></div><div className="stat-number">{new Set(records.map(r=>safeText(r.location).trim()).filter(Boolean)).size}</div><div className="stat-foot">Named localities</div></div>
                <div className="stat-card"><div className="stat-label">SPECIES DIVERSITY <Leaf size={17}/></div><div className="stat-number">{new Set(records.map(r => safeText(r.species).trim().toLocaleLowerCase()).filter(Boolean)).size}</div><div className="stat-foot">Distinct recorded names</div></div>
              </div>
              <div className="toolbar">
                <div className="search-wrap"><Search size={17}/><input aria-label="Search observations" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search species, site, notes…"/></div>
                <div className="filter-wrap"><Filter size={16}/><FilterSelect label="Filter observations by taxonomic group" value={groupFilter} options={["All groups", ...groups]} onChange={setGroupFilter}/></div>
                <div className="filter-wrap habitat-filter"><FilterSelect label="Filter observations by habitat" value={habitatFilter} options={["All habitats", ...habitats]} onChange={setHabitatFilter}/></div>
                <button className="button secondary export-button" disabled={!filtered.length} onClick={()=>exportCSV(filtered)}><Download size={16}/> Export CSV</button>
              </div>
              <div className="table-card">
                <div className="table-header"><div><h2>Observation log</h2><p>{filtered.length} record{filtered.length===1?"":"s"} shown</p></div><span className="table-tag"><span className="status-dot"/> {cloudConfigured && cloudSession ? "Private cloud workspace" : "Local database"}</span></div>
                {filtered.length === 0 ? (
                  <div className="empty-state"><div className="empty-icon"><Amphora size={28}/></div><h3>{records.length ? "No matching observations" : "Your field journal starts here"}</h3><p>{records.length ? "Try changing the search or filters." : "Add your first frog, gecko, snake, or other herpetofauna sighting."}</p><button className="button primary" onClick={()=>{resetForm();setView("new");}}><Plus size={16}/> Record your first observation</button></div>
                ) : (
                  <div className="records-list">
                    {filtered.map(r=><article className="record-row" key={r.id}>
                      <div className="record-thumb">{(r.photos?.[0]?.data || r.photoData) ? <img src={r.photos?.[0]?.data || r.photoData} alt={`Photograph attached to ${r.species || "observation"}`}/> : <div className="thumb-placeholder"><Activity size={22}/></div>}</div>
                      <div className="record-main"><div className="record-title"><em>{r.species}</em></div><div className="record-common">{r.commonName ? safeText(r.commonName) : "Common name not entered"}</div><div className="record-meta"><span className={`group-pill ${safeText(r.group || "unclassified").toLowerCase()}`}>{r.group === "Amphibian" ? "🐸 Amphibian" : r.group === "Reptile" ? "🐍 Reptile" : r.group}</span><span><MapPin size={13}/>{r.location || (r.latitude && r.longitude ? `${r.latitude}, ${r.longitude}` : "Location not recorded")}</span></div></div>
                      <div className="record-details"><div>{r.observedAt ? new Date(r.observedAt).toLocaleString([], {dateStyle:"medium",timeStyle:"short"}) : "Date unknown"}</div><span>Individuals: {r.count || 1}</span>{r.projectName && <span>Project: {r.projectName}</span>}{r.askForId && <span className="record-flag">Ask for ID</span>}<span>{r.visibility || "Private"} · {cloudConfigured && cloudSession ? "Private cloud" : "Local only"}</span></div>
                      <button className="icon-button" title="View observation" aria-label={`View ${r.species}`} onClick={()=>setViewingRecord(r)}><Eye size={16}/></button>
                      <button className="icon-button edit-button" title="Edit observation" aria-label={`Edit ${r.species}`} onClick={()=>editRecord(r)}><Pencil size={16}/></button>
                      <button className="icon-button delete-button" title="Delete observation" aria-label={`Delete ${r.species}`} onClick={()=>remove(r.id)}><Trash2 size={17}/></button>
                    </article>)}
                  </div>
                )}
                <div className="table-bottom"><span>{cloudConfigured && cloudSession ? `Private cloud sync · ${cloudStatus}` : "Herpetoria stores records locally in this browser."}</span><button className="text-button" disabled={!records.length} onClick={()=>exportCSV(records)}><ArrowDownToLine size={15}/> Back up all records</button></div>
              </div>
              <div className="prototype-note"><CircleHelp size={17}/><div><strong>Prototype note</strong><p>The species reference list contains 618 entries. Drafts, multiple photos, identification requests, privacy labels and CSV/JSON backups are supported. In configured cloud mode, workspace data is private to the signed-in account; visibility labels do not publish records. Place search needs internet; photo coordinates are read only when GPS metadata exists. Export backups regularly.</p></div></div>
            </>
          )}
          {viewingRecord && <div className="detail-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setViewingRecord(null); }}><section className="record-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="record-detail-title"><div className="detail-heading"><div><span className="eyebrow">SAVED FIELD RECORD</span><h2 id="record-detail-title"><em>{viewingRecord.species || "Unidentified observation"}</em></h2><p>{viewingRecord.commonName || "Common name not recorded"}</p></div><button type="button" className="icon-button" aria-label="Close observation details" onClick={() => setViewingRecord(null)}><X size={18}/></button></div><div className="detail-grid"><div><span>Group</span><strong>{viewingRecord.group || "Unclassified"}</strong></div><div><span>Research project</span><strong>{viewingRecord.projectName || "Not assigned"}</strong></div><div><span>Individuals</span><strong>{viewingRecord.count || "Not recorded"}</strong></div><div><span>Observed at (local)</span><strong>{viewingRecord.observedAt ? viewingRecord.observedAt.replace("T", " ") : "Not recorded"}</strong></div><div><span>Locality</span><strong>{viewingRecord.location || "Not recorded"}</strong></div><div><span>Coordinates</span><strong>{viewingRecord.latitude && viewingRecord.longitude ? `${viewingRecord.latitude}, ${viewingRecord.longitude}` : "Not recorded"}</strong></div><div><span>Habitat / microhabitat</span><strong>{viewingRecord.habitat || "Not recorded"} · {viewingRecord.microhabitat || "Not recorded"}</strong></div><div><span>Behaviour</span><strong>{viewingRecord.behaviour || "Not recorded"}</strong></div><div><span>Identification confidence</span><strong>{viewingRecord.confidence || "Not recorded"}</strong></div><div><span>Weather</span><strong>{viewingRecord.weather || "Not recorded"}</strong></div><div><span>Temperature / humidity</span><strong>{viewingRecord.temperature ? `${viewingRecord.temperature} °C` : "Temperature not recorded"} · {viewingRecord.humidity ? `${viewingRecord.humidity}% RH` : "Humidity not recorded"}</strong></div><div><span>Record created</span><strong>{viewingRecord.createdAt ? new Date(viewingRecord.createdAt).toLocaleString() : "Not recorded for this older record"}</strong></div><div><span>Last edited</span><strong>{viewingRecord.updatedAt ? new Date(viewingRecord.updatedAt).toLocaleString() : "No edit timestamp recorded"}</strong></div></div>{viewingRecord.notes && <div className="detail-notes"><strong>Field notes</strong><p>{viewingRecord.notes}</p></div>}{(viewingRecord.photos?.length ? viewingRecord.photos : (viewingRecord.photoData ? [{name:viewingRecord.photoName || "Photograph",data:viewingRecord.photoData}] : [])).length > 0 && <div className="detail-photos">{(viewingRecord.photos?.length ? viewingRecord.photos : (viewingRecord.photoData ? [{name:viewingRecord.photoName || "Photograph",data:viewingRecord.photoData}] : [])).map((photo,i)=><figure key={`${photo.name}-${i}`}><img src={photo.data} alt={photo.name || `Observation photo ${i+1}`} onError={e => { e.currentTarget.style.display="none"; e.currentTarget.parentElement.classList.add("photo-load-error"); }}/><figcaption>{photo.name || `Photo ${i+1}`}</figcaption></figure>)}</div>}<div className="detail-actions"><button className="button secondary" onClick={() => setViewingRecord(null)}>Close</button><button className="button primary" onClick={() => { const r=viewingRecord; setViewingRecord(null); editRecord(r); }}><Pencil size={16}/> Edit record</button></div></section></div>}
          <footer className="footer"><span>{settings.appName || "Herpetoria"} · {settings.caption || "Explore. Observe. Document."}</span><span>Field journal 1.14.0 <span className="footer-dot">•</span> India</span></footer>
        </div>
      </main>
    </div>
  );
}
