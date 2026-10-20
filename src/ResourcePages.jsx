import React, { useState } from 'react';
import { Activity, BookMarked, BookOpen, Camera, Eye, Leaf, MapPin, Search, ShieldCheck, Check, ChevronDown } from 'lucide-react';
import speciesChecklist from './species.json';
import glossaryData from './glossaryData.json';

const sources = {
  ethical: [
    ['PARC — Ethical Herping and Observation Standards', 'https://parcplace.org/species/ethos/'],
    ['Herpetological Society of Singapore — Ethics in Herping', 'https://herpsocsg.com/ethics-in-herping/'],
    ['Bletz et al. (2023), Disinfection protocols for herpetofaunal pathogens, Herpetological Review 54(2): 200–203', 'https://www.usgs.gov/publications/disinfection-protocols-herpetofaunal-pathogens'],
    ['Cornell Wildlife Health Lab — What the Heck Is Herping?', 'https://cwhl.vet.cornell.edu/article/what-heck-herping'],
    ['USGS — Wildlife disease and biosecurity resources', 'https://www.usgs.gov/'],
    ['IUCN Red List — Conservation information', 'https://www.iucnredlist.org/']
  ],
  photography: [
    ['IUCN SSC Amphibian Specialist Group — Photographing Frogs and Other Amphibians', 'https://www.iucn-amphibians.org/resources/publications/photographing-amphibians-ebook/'],
    ['Herpetological Society of Singapore — Ethics in Herping', 'https://herpsocsg.com/ethics-in-herping/']
  ],
  taxonomy: [
    ['Amphibian Species of the World', 'https://amphibiansoftheworld.amnh.org/'],
    ['The Reptile Database', 'https://reptile-database.reptarium.cz/'],
    ['IUCN Red List of Threatened Species', 'https://www.iucnredlist.org/'],
    ['AmphibiaWeb', 'https://amphibiaweb.org/'],
    ['GBIF — Global Biodiversity Information Facility', 'https://www.gbif.org/'],
    ['VertNet', 'https://vertnet.org/'],
    ['IUCN Red List Guidelines', 'https://www.iucnredlist.org/resources/redlistguidelines']
  ]
};
function ResourceSelect({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => { if (!open) return undefined; const close = event => { if (!ref.current?.contains(event.target)) setOpen(false); }; document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close); }, [open]);
  return <div className="field themed-select-field resource-themed-select"><span>{label}</span><div className="themed-select-wrap" ref={ref}><button type="button" className="themed-select-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(v => !v)}><span className="themed-select-value">{value}</span><ChevronDown size={16} className={open ? 'select-chevron open' : 'select-chevron'}/></button>{open && <div className="themed-select-menu" role="listbox" aria-label={label}>{options.map(option => <button type="button" role="option" aria-selected={value === option} key={option} className={`themed-select-option ${value === option ? 'selected' : ''}`} onClick={() => { onChange(option); setOpen(false); }}><span className="themed-option-label">{option}</span>{value === option && <Check size={15}/>}</button>)}</div>}</div></div>;
}

function SourcePanel({ title, intro, links }) {
  return <div className="source-panel"><strong>{title}</strong><p>{intro}</p><strong>References and further reading</strong><ul>{links.map(([label,url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></div>;
}
function ResourceCard({ icon: Icon, title, children }) {
  return <article className="resource-card"><div className="resource-icon"><Icon size={21}/></div><h2>{title}</h2><p>{children}</p></article>;
}
export function EthicalResource() {
  const [checked, setChecked] = useState([]);
  const sections = [
    { number: '01', title: 'Observe first', subtitle: 'Watch from a respectful distance.', points: ['Let the animal behave naturally.', 'Record behaviour, habitat and surroundings.', 'Use zoom instead of approaching too closely.', 'If it retreats or shows stress, move away.'] },
    { number: '02', title: 'Keep habitats intact', subtitle: 'Refuges are important.', points: ['Do not break plants, peel bark or dig burrows.', 'Avoid moving rocks and logs just to find animals.', 'Prefer animals already visible and active.', 'Restore refuges carefully if a permitted survey requires checking them.'] },
    { number: '03', title: 'Avoid handling', subtitle: 'Observe; do not touch.', points: ['Handling can cause stress, injury and disease transfer.', 'Never handle venomous, unidentified or distressed animals.', 'Capture only when justified, authorised and properly trained.', "Put your safety and the animal's welfare first."] },
    { number: '04', title: 'Photograph responsibly', subtitle: 'Capture natural behaviour.', points: ['Photograph the animal where it is found.', 'Use natural light or controlled illumination.', 'Never restrain, bait, chill, wet or reposition an animal.', 'Stop if it shows distress or abandons its refuge.'] },
    { number: '05', title: 'Prevent disease spread', subtitle: 'Clean equipment between sites.', points: ['Remove mud, soil and organic material from gear.', 'Follow a validated cleaning and disinfection protocol.', 'Do not transfer animals, water or wet equipment between water bodies.', 'Keep disinfectants out of natural habitats.'] },
    { number: '06', title: 'Protect sensitive records', subtitle: 'Share location data carefully.', points: ['Obtain permission and follow local regulations.', 'Avoid disturbing eggs, nests and breeding sites.', 'Withhold exact coordinates for sensitive species when necessary.', 'Check and remove GPS metadata before sharing photographs.'] },
    { number: '07', title: 'Record honestly', subtitle: 'Good data begins with accurate notes.', points: ['Record date, time, habitat and behaviour.', 'Use the lowest taxonomic level supported by evidence.', 'Mark uncertain identifications as provisional.', 'Keep original photographs and field notes.'] }
  ];
  const checklist = ['I have permission to survey this site.', 'I can observe without handling or disturbing wildlife.', 'I have left refuges and vegetation intact.', 'I have recorded observations and uncertainty accurately.', 'I have checked image metadata before sharing.', 'My equipment is clean before visiting another site.', 'I have removed my litter and left the site as I found it.'];
  const toggle = index => setChecked(previous => previous.includes(index) ? previous.filter(item => item !== index) : [...previous, index]);
  return <>
    <div className="page-heading"><div><div className="eyebrow">FIELD RESOURCES · RESPONSIBLE PRACTICE</div><h1>Ethical herping</h1><p>Observe responsibly. Document accurately. Leave wildlife undisturbed.</p></div></div>
    <header className="ethical-hero"><div className="ethical-hero-copy"><span>FIELD ETHICS</span><h2>Leave no trace. Take only evidence.</h2><p>Protect animal welfare, habitat integrity, personal safety and the quality of scientific records.</p></div><img src={`${import.meta.env.BASE_URL || "/"}images/resources/ethical-herping-frog.jpg`} alt="Illustrative frog resting naturally on a leaf" loading="lazy"/></header>
    <p className="resource-image-note">Illustrative wildlife image only; not a verified species record or identification reference.</p>
    <div className="resource-grid ethical-guideline-grid" aria-label="Ethical herping guidelines">{sections.map(section => <article className="resource-card ethical-guideline-card" key={section.number}><span className="ethical-number">GUIDELINE {section.number}</span><h2>{section.title}</h2><p className="ethical-subtitle">{section.subtitle}</p><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></article>)}</div>
    <section className="resource-panel ethical-check-panel"><h2>Quick field check</h2><p>Use this checklist before, during and after a survey.</p><div className="ethical-checklist">{checklist.map((item,index) => <label className="ethical-check" key={item}><input type="checkbox" checked={checked.includes(index)} onChange={() => toggle(index)}/><span>{item}</span></label>)}</div><p className="ethical-progress" aria-live="polite">{checked.length} of {checklist.length} checks completed.</p></section>
    <section className="resource-panel ethical-warning"><h2>If an animal appears distressed</h2><p>Stop, increase your distance and allow it to retreat. Do not continue photographing or attempt to restrain it. For injury or immediate threat, contact an authorised wildlife professional.</p></section>
    <SourcePanel title="Important note" intro="This is general educational guidance. It does not replace local laws, permit conditions, institutional ethics approval, expert advice or current biosecurity protocols. Research involving capture or handling requires appropriate justification, training and authorisation." links={sources.ethical}/>
    <p className="ethical-footer">Ethical fieldwork collects useful evidence while leaving animals and their habitats as undisturbed as possible.</p>
  </>;
}
const imageBase = `${import.meta.env.BASE_URL || "/"}images/resources/`;

const photoExamples = [
  {
    title: "Whole-animal view",
    description: "Show the complete body, outline and pattern.",
    src: `${imageBase}id-photography-lizard.jpg`,
    alt: "Lizard photographed from the side, showing its complete body and pattern."
  },
  {
    title: "Diagnostic close-up",
    description: "Capture the head profile and visible characters.",
    src: `${imageBase}id-photography-head-detail.jpg`,
    alt: "Close-up of a reptile's head, eye and visible scales."
  },
  {
    title: "Habitat context",
    description: "Show the substrate, vegetation and surroundings.",
    src: `${imageBase}id-photography-habitat.jpg`,
    alt: "Natural streamside habitat with rocks, leaf litter and vegetation."
  }
];

const sections = [
  {
    number: "01",
    title: "Whole-animal and habitat views",
    subtitle: "Show the animal and its surroundings.",
    points: [
      "Take one photograph showing the entire animal.",
      "Take a wider view of the habitat or refuge.",
      "Keep the body outline, pattern and posture visible.",
      "Avoid cropping important features."
    ]
  },
  {
    number: "02",
    title: "Diagnostic views",
    subtitle: "Photograph useful characters when naturally visible.",
    points: [
      "Frogs: dorsal and side views, head profile, eye, tympanum, toes, webbing and skin texture.",
      "Reptiles: head profile, body pattern, limbs, toes, scales and tail.",
      "Diagnostic features vary among taxa.",
      "Never force a pose or handle an animal to obtain a view."
    ]
  },
  {
    number: "03",
    title: "Scale and size",
    subtitle: "Record size without disturbing the animal.",
    points: [
      "Use a scale only when it can be placed safely without touching or restraining the animal.",
      "If no scale is available, give an honest size estimate.",
      "Record whether the size was measured or estimated.",
      "Never imply that an estimate is an exact measurement."
    ]
  },
  {
    number: "04",
    title: "Lighting and colour",
    subtitle: "Preserve the animal's natural appearance.",
    points: [
      "Prefer diffuse natural light where possible.",
      "Avoid harsh flash, deep shadows and blown highlights.",
      "Keep the original image; avoid filters that change diagnostic colours or patterns.",
      "Stop using flash if the animal reacts."
    ]
  },
  {
    number: "05",
    title: "Focus and sharpness",
    subtitle: "Keep important characters clear.",
    points: [
      "Focus on the eye or another relevant feature.",
      "Hold the camera steady and check for motion blur.",
      "Ensure diagnostic characters are not hidden by shadows or vegetation.",
      "Do not approach closer if it changes the animal's behaviour."
    ]
  },
  {
    number: "06",
    title: "Metadata and field notes",
    subtitle: "Preserve the evidence behind the image.",
    points: [
      "Keep the original file and EXIF metadata when available.",
      "Record date, time, broad locality, habitat and microhabitat.",
      "Add behaviour, size estimate and identification confidence.",
      "Check the device clock and coordinate source.",
      "Remove precise GPS metadata before publicly sharing sensitive records."
    ]
  }
];

const identificationChecklist = [
  "I have sharp, useful photographs obtained without disturbing the animal.",
  "I have included whole-animal and habitat views where possible.",
  "I have recorded the date, broad locality, habitat and microhabitat.",
  "I have stated the approximate size and how it was estimated.",
  "I have separated visible characters from my proposed identification.",
  "I have marked uncertain identifications as provisional.",
  "I have retained the original photographs.",
  "I have checked location metadata before sharing."
];

export function PhotographyResource() {
  const [checked, setChecked] = useState([]);

  const toggleCheck = (index) => {
    setChecked((previous) =>
      previous.includes(index)
        ? previous.filter((item) => item !== index)
        : [...previous, index]
    );
  };

  return (
    <main className="id-photo-guide">
      <style>{`
        .id-photo-guide {
          --id-green: #315b40;
          --id-muted: var(--text-secondary, #69756c);
          --id-border: var(--border-subtle, #dce5dc);
          color: var(--text-primary, #202a22);
          max-width: 1000px;
          margin: 0 auto;
          font-family: inherit;
        }

        .id-photo-guide * {
          box-sizing: border-box;
        }

        .id-photo-eyebrow {
          color: var(--id-green);
          font-size: .76rem;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        .id-photo-hero {
          display: grid;
          grid-template-columns: 1fr .9fr;
          background: #183b27;
          color: white;
          border-radius: 16px;
          overflow: hidden;
          margin: 12px 0 10px;
        }

        .id-photo-hero-copy {
          padding: clamp(22px, 4vw, 36px);
          align-self: center;
        }

        .id-photo-hero h1 {
          color: white;
          font-size: clamp(2rem, 5vw, 3.1rem);
          line-height: 1.05;
          margin: 0 0 14px;
        }

        .id-photo-hero p {
          color: #e0e9e1;
          line-height: 1.6;
          margin: 0;
        }

        .id-photo-hero img {
          width: 100%;
          height: 100%;
          min-height: 230px;
          max-height: 340px;
          object-fit: cover;
        }

        .id-photo-principle {
          margin-top: 18px;
          padding: 12px 14px;
          border: 1px solid #73957a;
          border-radius: 10px;
          font-size: .92rem;
          line-height: 1.5;
        }

        .id-photo-caption {
          font-size: .78rem;
          color: var(--id-muted);
          line-height: 1.5;
          margin: 8px 0 20px;
        }

        .id-photo-examples {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }

        .id-photo-example {
          border: 1px solid var(--id-border);
          border-radius: 12px;
          overflow: hidden;
          min-width: 0;
        }

        .id-photo-example img {
          display: block;
          width: 100%;
          height: 165px;
          object-fit: cover;
        }

        .id-photo-example-copy {
          padding: 12px;
        }

        .id-photo-example h2 {
          font-size: .96rem;
          line-height: 1.35;
          margin: 0 0 5px;
        }

        .id-photo-example p {
          font-size: .86rem;
          line-height: 1.5;
          color: var(--id-muted);
          margin: 0;
        }

        .id-photo-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .id-photo-card {
          padding: 18px;
          border: 1px solid var(--id-border);
          border-radius: 14px;
          min-width: 0;
        }

        .id-photo-number {
          color: var(--id-green);
          font-size: .78rem;
          font-weight: 800;
          margin-bottom: 7px;
        }

        .id-photo-card h2,
        .id-photo-panel h2 {
          font-size: 1.08rem;
          line-height: 1.4;
          margin: 0 0 6px;
        }

        .id-photo-card p,
        .id-photo-panel > p {
          font-size: .9rem;
          line-height: 1.5;
          color: var(--id-muted);
          margin: 0 0 12px;
        }

        .id-photo-card ul,
        .id-photo-panel ul {
          padding-left: 19px;
          margin: 0;
        }

        .id-photo-card li,
        .id-photo-panel li {
          font-size: .91rem;
          line-height: 1.5;
          margin-bottom: 8px;
          padding-left: 2px;
        }

        .id-photo-panel {
          border: 1px solid var(--id-border);
          border-radius: 14px;
          padding: 20px;
          margin-top: 16px;
        }

        .id-photo-checklist {
          display: grid;
          gap: 12px;
          margin-top: 15px;
        }

        .id-photo-check {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: .91rem;
          line-height: 1.5;
          cursor: pointer;
        }

        .id-photo-check input {
          margin-top: 4px;
          accent-color: var(--id-green);
          flex-shrink: 0;
        }

        .id-photo-progress {
          color: var(--id-muted);
          font-size: .82rem;
          margin-top: 14px;
        }

        .id-photo-note {
          background: var(--surface-secondary, #f3f5f2);
        }

        .id-photo-references {
          line-height: 1.8;
          font-size: .9rem;
          overflow-wrap: anywhere;
        }

        .id-photo-references a {
          color: var(--text-primary, #315b40);
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .id-photo-footer {
          color: var(--id-muted);
          font-size: .82rem;
          line-height: 1.6;
          margin-top: 14px;
        }

        @media (max-width: 650px) {
          .id-photo-hero {
            grid-template-columns: 1fr;
          }

          .id-photo-hero img {
            min-height: 190px;
            max-height: 240px;
          }

          .id-photo-examples {
            grid-template-columns: 1fr;
          }

          .id-photo-example img {
            height: 210px;
          }

          .id-photo-grid {
            grid-template-columns: 1fr;
          }

          .id-photo-card,
          .id-photo-panel {
            padding: 15px;
          }
        }
      `}</style>

      <div className="id-photo-eyebrow">
        Field resources · Documentation
      </div>

      <header className="id-photo-hero">
        <div className="id-photo-hero-copy">
          <h1>Photography for Identification</h1>
          <p>
            Capture diagnostic evidence while keeping the animal
            undisturbed and preserving the original record.
          </p>

          <div className="id-photo-principle">
            <strong>Prioritise evidence over aesthetics.</strong>
            <br />
            A sharp, plain image may be more useful than a
            beautiful image without diagnostic details.
          </div>
        </div>

        <img
          src={`${imageBase}id-photography-lizard.jpg`}
          alt="Illustrative lizard photographed in its natural habitat"
          loading="lazy"
        />
      </header>

      <p className="id-photo-caption">
        Illustrative wildlife images only. Do not use these images
        to identify a species or infer its distribution. Assess your
        own original photographs and field evidence.
      </p>

      <section
        className="id-photo-examples"
        aria-label="Examples of useful photographic views"
      >
        {photoExamples.map((photo) => (
          <article className="id-photo-example" key={photo.title}>
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
            />
            <div className="id-photo-example-copy">
              <h2>{photo.title}</h2>
              <p>{photo.description}</p>
            </div>
          </article>
        ))}
      </section>

      <section
        className="id-photo-grid"
        aria-label="Photography guidance"
      >
        {sections.map((section) => (
          <article className="id-photo-card" key={section.number}>
            <div className="id-photo-number">
              GUIDELINE {section.number}
            </div>
            <h2>{section.title}</h2>
            <p>{section.subtitle}</p>
            <ul>
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="id-photo-panel">
        <h2>Before requesting an identification</h2>
        <p>
          Provide enough context for others to assess your record.
          Do not force a species-level identification from inadequate evidence.
        </p>

        <div className="id-photo-checklist">
          {identificationChecklist.map((item, index) => (
            <label className="id-photo-check" key={item}>
              <input
                type="checkbox"
                checked={checked.includes(index)}
                onChange={() => toggleCheck(index)}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>

        <div className="id-photo-progress" aria-live="polite">
          {checked.length} of {identificationChecklist.length} checks completed.
        </div>
      </section>

      <section className="id-photo-panel id-photo-note">
        <h2>Important guidance</h2>
        <ul>
          <li>
            Diagnostic characters differ among taxa; use specialist
            literature and taxon-specific identification keys.
          </li>
          <li>
            Photographs alone may not support definitive identification.
            Calls, measurements or other evidence may be necessary.
          </li>
          <li>
            Never restrain or reposition an animal to obtain a diagnostic view.
          </li>
          <li>
            Protect sensitive localities and follow applicable laws,
            permit conditions and ethical field protocols.
          </li>
        </ul>
      </section>

      <section className="id-photo-panel">
        <h2>References and further reading</h2>
        <ul className="id-photo-references">
          <li>
            <a
              href="https://www.iucn-amphibians.org/"
              target="_blank"
              rel="noreferrer"
            >
              IUCN SSC Amphibian Specialist Group
            </a>
            {" "}— amphibian resources and publications.
          </li>
          <li>
            <a
              href="https://herpsocsg.com/ethics-in-herping/"
              target="_blank"
              rel="noreferrer"
            >
              Herpetological Society of Singapore — Ethics in Herping
            </a>
          </li>
          <li>
            <a
              href="https://parcplace.org/"
              target="_blank"
              rel="noreferrer"
            >
              Partners in Amphibian and Reptile Conservation
            </a>
            {" "}— responsible field practices.
          </li>
          <li>
            <a
              href="https://cwhl.vet.cornell.edu/article/what-heck-herping"
              target="_blank"
              rel="noreferrer"
            >
              Cornell Wildlife Health Lab — What the Heck Is Herping?
            </a>
          </li>
        </ul>
      </section>

      <p className="id-photo-footer">
        General educational guidance. Always follow ethical observation
        practices and consult appropriate specialist references when
        identification is uncertain.
      </p>
    </main>
  );
}
export function FieldReference() {
  const [query,setQuery] = useState('');
  const [group,setGroup] = useState('All groups');
  const [family,setFamily] = useState('All families');
  const [genus,setGenus] = useState('All genera');
  const [status,setStatus] = useState('All IUCN statuses');
  const families = [...new Set(speciesChecklist.map(sp => (sp.family || '').replace(/\s*\([^)]*\)$/, '').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const genera = [...new Set(speciesChecklist.map(sp => sp.genus || (sp.scientificName || '').split(' ')[0]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const statuses = [...new Set(speciesChecklist.map(sp => (sp.scientificName === 'Ophiophagus kalinga' ? 'VU' : (sp.iucn || '').trim()).split(' (as ')[0]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const q = query.trim().toLowerCase();
  const matches = speciesChecklist.filter(sp => {
    const spGenus = sp.genus || (sp.scientificName || '').split(' ')[0];
    const spFamily = (sp.family || '').replace(/\s*\([^)]*\)$/, '').trim();
    const spStatus = (sp.scientificName === 'Ophiophagus kalinga' ? 'VU' : (sp.iucn || '').trim()).split(' (as ')[0];
    const text = `${sp.scientificName||''} ${sp.commonName||''} ${spGenus||''} ${spFamily||''}`.toLowerCase();
    return (!q || text.includes(q)) && (group==='All groups'||sp.group===group) && (family==='All families'||spFamily===family) && (genus==='All genera'||spGenus===genus) && (status==='All IUCN statuses'||(status==='Not recorded'?!spStatus:spStatus===status));
  });
  const resetFilters = () => { setQuery(''); setGroup('All groups'); setFamily('All families'); setGenus('All genera'); setStatus('All IUCN statuses'); };
  return <>
    <div className="page-heading"><div><div className="eyebrow">REFERENCE LIBRARY · DATA-LIMITED</div><h1>Amphibian and reptile field reference</h1><p>Browse the existing checklist and distinguish documented metadata from fields that still need evidence.</p></div></div>
    <div className="photo-guide-intro"><BookMarked size={24}/><div><strong>Checklist browser, not a verified field guide</strong><p>The current inventory does not consistently provide diagnostic characters, habitat, similar species or cited distribution. Missing fields are shown as a dash (-) rather than filled by guesswork.</p></div></div>
    <div className="inventory-filters resource-filters">
      <label className="search-wrap"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search scientific name, common name or family" aria-label="Search field reference"/></label>
      <ResourceSelect label="Group" value={group} options={["All groups", "Amphibian", "Reptile"]} onChange={setGroup}/>
      <ResourceSelect label="Family" value={family} options={["All families", ...families]} onChange={setFamily}/>
      <ResourceSelect label="Genus" value={genus} options={["All genera", ...genera]} onChange={setGenus}/>
      <ResourceSelect label="IUCN status" value={status} options={["All IUCN statuses", ...statuses, "Not recorded"]} onChange={setStatus}/>
      <button className="button secondary inventory-reset" onClick={resetFilters}>Reset filters</button>
    </div>
    <p className="resource-result-count">{matches.length} checklist entries match · displaying up to 80</p>
    <div className="field-reference-list">{matches.slice(0,80).map((sp,i)=>{
      const spGenus = sp.genus || (sp.scientificName || '').split(' ')[0];
      const iucn = (sp.scientificName === 'Ophiophagus kalinga' ? 'VU' : (sp.iucn || '').trim()).split(' (as ')[0];
      return <article className="field-reference-card" key={sp.taxonId||`${sp.scientificName}-${i}`}>
        <div className="field-reference-heading"><div><h2><em>{sp.acceptedScientificName||sp.scientificName||'-'}</em></h2><p>{sp.commonName||'-'} · {(sp.family||'-')}</p></div><span className={`verification-pill ${sp.taxonomicVerificationStatus==='verified'?'verified':'unverified'}`}>{sp.taxonomicVerificationStatus==='verified'?'Taxonomy marked verified':'Taxonomy unverified'}</span></div>
        <dl className="field-reference-data">{[['Group',sp.group||'-'],['Authorship',sp.authorship||'-'],['Diagnostic features','-'],['Habitat / microhabitat','-'],['Similar species','-'],['Distribution',sp.distribution||'-'],['Conservation',iucn||'-'],['Identification note',sp.taxonomicVerificationStatus==='verified'?'Taxonomic name marked verified; field identification still requires character-level assessment':'Unverified dataset entry; do not treat as confirmed']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="field-reference-sources">{sp.taxonomicSourceUrl&&<a href={sp.taxonomicSourceUrl} target="_blank" rel="noreferrer">Taxonomy source</a>}{sp.distributionSourceUrl&&<a href={sp.distributionSourceUrl} target="_blank" rel="noreferrer">Distribution source</a>}{sp.conservationSourceUrl&&<a href={sp.conservationSourceUrl} target="_blank" rel="noreferrer">Conservation source</a>}{!sp.taxonomicSourceUrl&&!sp.distributionSourceUrl&&!sp.conservationSourceUrl&&<span>-</span>}</div>
      </article>;
    })}</div>{matches.length>80&&<p className="table-bottom">Showing first 80 matches. Refine your search to view specific taxa.</p>}
    <SourcePanel title="Profile status: incomplete reference data" intro="Species-specific claims should be added only with a named, traceable source and review date. This list is not a substitute for expert verification, a current regional key or an authoritative conservation assessment." links={sources.taxonomy}/>
  </>;
}
export function Glossary() {
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('All sections');
 const categories=[...new Set(glossaryData.map(item=>item.category))];
 const filtered=glossaryData.filter(item=>(category==='All sections'||item.category===category)&&`${item.term} ${item.definition} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase()));
 const grouped=categories.map(name=>({name,items:filtered.filter(item=>item.category===name)})).filter(group=>group.items.length);
 return <><div className="page-heading"><div><div className="eyebrow">FIELD RESOURCES · QUICK REFERENCE</div><h1>Herpetology and ecology glossary</h1><p>A field reference for amphibian and reptile identification, ecological surveys, behaviour, habitat use, data recording and conservation. Some terms vary among taxonomic groups; use specialist literature for formal identification and research conclusions.</p></div></div><div className="glossary-tools"><label className="search-wrap glossary-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search a term or definition" aria-label="Search glossary"/></label><ResourceSelect label="Section" value={category} options={["All sections", ...categories]} onChange={setCategory}/></div><p className="resource-result-count">{filtered.length} terms · source glossary content retained</p><div className="glossary-sections">{grouped.map(group=><section className="glossary-section" key={group.name}><h2 className="glossary-section-heading">{group.name}</h2><div className="glossary-list">{group.items.map(item=><article className="glossary-entry" key={`${item.category}-${item.term}`}><h3>{item.term}</h3><p>{item.definition}</p></article>)}</div></section>)}</div>{!filtered.length&&<div className="empty-state"><h3>No matching terms</h3><p>Try a different term or section.</p></div>}<section className="resource-panel"><h2>Using this glossary in fieldwork</h2><ul className="field-checklist">{['Record observations separately from interpretations; habitat use alone does not prove preference.','Standardise terms for encounters, individuals, habitat, microhabitat, effort and identification confidence.','Preserve uncertainty and use the lowest taxonomic level supported by the evidence.','Record date, time, location, weather, substrate and behaviour where relevant.','Protect sensitive localities by restricting precise coordinates when disclosure could create risk.','Use traceable references for formal taxonomy, distribution and conservation assessments.'].map(item=><li key={item}>{item}</li>)}</ul></section><SourcePanel title="References and further reading" intro="These working definitions support field notes and general interpretation. Consult specialist publications and taxon-specific identification keys for formal research or diagnostic decisions." links={sources.taxonomy}/></>;
}
