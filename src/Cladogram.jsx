import React from 'react';
import { GitBranch, Download, ExternalLink, BookOpen } from 'lucide-react';

const references = [
  ['Western Ghats amphibian checklist (2020)', 'https://threatenedtaxa.org/index.php/JoTT/checklists/amphibians/westernghats'],
  ['Western Ghats reptile checklist v1.3 (2025)', 'https://threatenedtaxa.org/index.php/JoTT/checklists/reptiles/westernghats'],
  ['Amphibian Species of the World — AMNH', 'https://amphibiansoftheworld.amnh.org/'],
  ['The Reptile Database', 'https://reptile-database.reptarium.cz/'],
  ['Pyron, Burbrink & Wiens (2013), squamate phylogeny', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3682911/'],
  ['Yuan et al. (2019), Astrobatrachinae and Western Ghats frog relationships', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6419720/']
];

export function Cladogram() {
  const resourceBase = `${import.meta.env.BASE_URL || "/"}resources/`;
  return <>
    <div className="page-heading"><div><div className="eyebrow">EVOLUTIONARY REFERENCE · CHECKLIST GROUPS</div><h1>Cladogram</h1><p>Explore the supplied species-level expandable tree for the South Indian herpetofauna checklist.</p></div></div>
    <section className="resource-panel cladogram-data-summary"><div className="cladogram-card-heading"><span className="resource-icon"><GitBranch size={21}/></span><div><h2>South Indian herpetofauna tree</h2><p>618 species tips · 255 amphibians · 363 reptiles · 30 family labels · 109 genera</p></div></div>
      <p>The tree uses the checklist provided with this project. Higher-level clades reflect a simplified synthesis of published phylogenetic hypotheses. Family and genus branches primarily organise the checklist; this is not a fully resolved species phylogeny.</p>
      <div className="cladogram-actions"><a className="button secondary" href={`${resourceBase}south_indian_herpetofauna_species_tree.html`} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Open standalone tree</a><a className="button secondary" href={`${resourceBase}south_indian_herpetofauna_species_tree.html`} download="south_indian_herpetofauna_species_tree.html"><Download size={15}/> Download HTML</a><a className="button secondary" href={`${resourceBase}south_indian_herpetofauna_tree_data.json`} download="south_indian_herpetofauna_tree_data.json"><Download size={15}/> Download tree data (JSON)</a></div>
    </section>
    <section className="cladogram-embed-panel"><iframe title="Interactive South Indian herpetofauna species tree" src={`${resourceBase}south_indian_herpetofauna_species_tree.html`} loading="lazy"/></section>
    <section className="resource-panel cladogram-note"><h2>Scientific interpretation</h2><ul className="field-checklist"><li>Species tips preserve the supplied checklist's labels and membership; taxonomic verification is incomplete for some entries.</li><li>The broad evolutionary backbone is a simplified synthesis, not a single fully resolved phylogeny. Family and genus branches may be for navigation rather than exact sister-group claims.</li><li>Endemicity flags are inherited from the source checklist and are not independently verified in this build.</li><li>Branch lengths do not represent time or genetic distance. Verify accepted names and placements before publication.</li></ul></section>
    <section className="source-panel cladogram-sources"><strong><BookOpen size={16}/> References and further reading</strong><p>These sources support regional inventory and broad phylogenetic context; they do not independently validate every tip or placement in the supplied tree.</p><ul>{references.map(([label,url])=><li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></section>
  </>;
}
