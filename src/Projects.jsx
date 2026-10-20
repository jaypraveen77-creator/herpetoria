import React, { useMemo, useState } from 'react';
import { CalendarDays, ClipboardCheck, FileText, FolderKanban, MapPin, Pencil, Plus, Save, Trash2, X } from 'lucide-react';

const blankProject = { name: '', code: '', site: '', targetTaxa: 'Amphibians and reptiles', startDate: '', endDate: '', status: 'Planning', objectives: '', methods: '', permits: '', notes: '' };
const statuses = ['Planning', 'Active', 'Paused', 'Completed', 'Archived'];
const uid = () => globalThis.crypto?.randomUUID?.() || `project-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function ProjectsWorkspace({ projects, onChange, records = [], onRecordsChange = () => {} }) {
  const [draft, setDraft] = useState(blankProject);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const filtered = useMemo(() => projects.filter(p => `${p.name} ${p.code} ${p.site} ${p.targetTaxa} ${p.status} ${p.objectives}`.toLowerCase().includes(query.trim().toLowerCase())), [projects, query]);
  const beginNew = () => { setDraft(blankProject); setEditingId(''); setShowForm(true); setNotice(''); };
  const beginEdit = project => { setDraft({ ...blankProject, ...project }); setEditingId(project.id); setShowForm(true); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const save = event => {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) { setNotice('A project name is required.'); return; }
    if (projects.some(p => p.id !== editingId && p.name.trim().toLowerCase() === name.toLowerCase())) { setNotice('A project with this name already exists. Use a distinct name so field records can be assigned unambiguously.'); return; }
    const now = new Date().toISOString();
    const project = { ...draft, name, code: draft.code.trim(), site: draft.site.trim(), id: editingId || uid(), createdAt: editingId ? (projects.find(p => p.id === editingId)?.createdAt || now) : now, updatedAt: now };
    onChange(editingId ? projects.map(p => p.id === editingId ? project : p) : [project, ...projects]);
    setShowForm(false); setDraft(blankProject); setEditingId(''); setNotice(editingId ? 'Project updated on this device.' : 'Project created on this device.');
  };
  const remove = project => {
    if (!window.confirm(`Delete the project “${project.name}”? Existing observations will remain; their saved project name will not be deleted.`)) return;
    onChange(projects.filter(p => p.id !== project.id));
    onRecordsChange(records.map(record => record.projectId === project.id ? { ...record, projectId: "" } : record));
    setNotice(`Project “${project.name}” deleted. Existing observations and their saved project-name snapshots were retained, but the project link was removed.`);
  };
  const update = (key, value) => setDraft(old => ({ ...old, [key]: value }));
  return <>
    <div className="page-heading"><div><div className="eyebrow">FIELD WORKSPACE · RESEARCH MANAGEMENT</div><h1>Research projects</h1><p>Organise field studies, objectives, sampling methods, sites and permits. Assign observations to a project when recording them in the field.</p></div><button type="button" className="button primary" onClick={beginNew}><Plus size={16}/> New project</button></div>
    <div className="project-summary-grid"><div className="project-summary"><span>Total projects</span><strong>{projects.length}</strong></div><div className="project-summary"><span>Active</span><strong>{projects.filter(p => p.status === 'Active').length}</strong></div><div className="project-summary"><span>Completed</span><strong>{projects.filter(p => p.status === 'Completed').length}</strong></div></div>
    {notice && <div className="notice" role="status"><span>{notice}</span><button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={15}/></button></div>}
    {showForm && <form className="project-form-card" onSubmit={save}><div className="settings-card-heading"><span className="settings-icon"><FolderKanban size={19}/></span><div><h2>{editingId ? 'Edit research project' : 'Create research project'}</h2><p>Keep study planning and field metadata together on this device.</p></div></div>
      <div className="field-grid"><label className="field"><span>Project name <b>*</b></span><input required maxLength="120" value={draft.name} onChange={e => update('name', e.target.value)} placeholder="e.g. Campus gecko microhabitat study"/></label><label className="field"><span>Short code (optional)</span><input maxLength="24" value={draft.code} onChange={e => update('code', e.target.value)} placeholder="e.g. BU-GECKO-01"/></label>
      <label className="field"><span>Study site / region</span><input maxLength="200" value={draft.site} onChange={e => update('site', e.target.value)} placeholder="e.g. Bharathiar University campus"/></label><label className="field"><span>Target taxa</span><input maxLength="200" value={draft.targetTaxa} onChange={e => update('targetTaxa', e.target.value)} placeholder="e.g. Geckos, frogs, snakes"/></label>
      <label className="field"><span>Start date</span><input type="date" value={draft.startDate} onChange={e => update('startDate', e.target.value)}/></label><label className="field"><span>End date</span><input type="date" min={draft.startDate || undefined} value={draft.endDate} onChange={e => update('endDate', e.target.value)}/></label>
      <label className="field"><span>Status</span><div className="project-status-options">{statuses.map(status => <button key={status} type="button" className={`project-status-option ${draft.status === status ? 'selected' : ''}`} onClick={() => update('status', status)} aria-pressed={draft.status === status}>{status}</button>)}</div></label>
      <label className="field field-full"><span>Research questions / objectives</span><textarea rows="3" maxLength="3000" value={draft.objectives} onChange={e => update('objectives', e.target.value)} placeholder="What are you investigating? What hypotheses or predictions will you test?"/></label>
      <label className="field field-full"><span>Sampling design and methods</span><textarea rows="3" maxLength="3000" value={draft.methods} onChange={e => update('methods', e.target.value)} placeholder="Survey effort, transects, encounter surveys, camera traps, measurements, analysis plan…"/></label>
      <label className="field field-full"><span>Permits, approvals and permissions</span><textarea rows="2" maxLength="2000" value={draft.permits} onChange={e => update('permits', e.target.value)} placeholder="Permit reference, landowner permission, ethics approval or not applicable / pending"/></label>
      <label className="field field-full"><span>Field notes / next actions</span><textarea rows="3" maxLength="4000" value={draft.notes} onChange={e => update('notes', e.target.value)} placeholder="Site access, equipment checklist, planned tasks, risks, pending actions…"/></label></div>
      <div className="project-form-actions"><button type="button" className="button secondary" onClick={() => { setShowForm(false); setEditingId(''); }}>Cancel</button><button type="submit" className="button primary"><Save size={16}/> Save project</button></div>
    </form>}
    <label className="search-wrap project-search"><FileText size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search projects, sites, taxa or status" aria-label="Search research projects"/></label>
    {!filtered.length ? <div className="empty-state project-empty"><div className="empty-icon"><FolderKanban size={25}/></div><h3>{projects.length ? 'No matching projects' : 'Your field research starts here'}</h3><p>{projects.length ? 'Try another search term.' : 'Create a project to keep its research questions, sites, methods and field notes organised. You can then assign observations to it.'}</p>{!projects.length && <button className="button primary" onClick={beginNew}><Plus size={16}/> Create first project</button>}</div> : <div className="projects-list">{filtered.map(project => <article className="project-card" key={project.id}><div className="project-card-heading"><span className="project-card-icon"><FolderKanban size={19}/></span><div className="project-title-wrap"><h2>{project.name}</h2><p>{project.code || 'No project code'}{project.site ? ` · ${project.site}` : ''}</p></div><span className={`project-status-pill ${project.status.toLowerCase()}`}>{project.status}</span></div>
      <div className="project-meta-row"><span><MapPin size={14}/>{project.site || 'Site not recorded'}</span><span><CalendarDays size={14}/>{project.startDate || 'Start date not set'}{project.endDate ? ` – ${project.endDate}` : ''}</span><span><ClipboardCheck size={14}/>{project.targetTaxa || 'Target taxa not recorded'}</span></div>
      {project.objectives && <div className="project-detail-block"><strong>Objectives / questions</strong><p>{project.objectives}</p></div>}{project.methods && <div className="project-detail-block"><strong>Sampling design / methods</strong><p>{project.methods}</p></div>}{project.permits && <div className="project-detail-block"><strong>Permits / approvals</strong><p>{project.permits}</p></div>}{project.notes && <div className="project-detail-block"><strong>Field notes / next actions</strong><p>{project.notes}</p></div>}
      <div className="project-card-actions"><button type="button" className="button secondary" onClick={() => beginEdit(project)}><Pencil size={15}/> Edit project</button><button type="button" className="button danger-outline" onClick={() => remove(project)}><Trash2 size={15}/> Delete</button></div></article>)}</div>}
    <section className="resource-panel project-guidance"><h2>Field research workflow</h2><ul className="field-checklist"><li>Write a focused research question and predictions before collecting data.</li><li>Standardise survey effort, site labels, habitat categories and observation protocols.</li><li>Record permit status, land access and relevant ethics or animal-welfare approvals.</li><li>Keep raw observations separate from derived metrics and interpretations.</li><li>Export regular JSON backups; project records and assigned observation metadata are included.</li></ul><p className="project-local-note">Projects are stored locally in this browser. They are not synced to another device or backed up automatically.</p></section>
  </>;
}
