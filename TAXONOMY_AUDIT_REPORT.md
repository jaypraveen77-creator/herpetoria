# Herpetoria taxonomy and species metadata audit

**Audit date:** 2026-10-20  
**Dataset:** `src/species.json` from Herpetoria v1.1  
**Original dataset backup:** `src/species.json.backup-2026-10-20.json` (byte-for-byte copy made before edits)  
**Scope note:** This is a structured quality audit plus a limited, evidence-backed correction pass. It is **not** a complete taxon-by-taxon verification of all 618 species.

## 1. Inventory and structural checks

- Records: **618** (255 amphibians; 363 reptiles according to the existing `group` field).
- Duplicate exact scientific-name strings: **0**.
- No blank values were found in the original `scientificName`, `commonName`, `group`, `family`, `genus`, `category`, or `endemicIndia` fields. The `iucn` field has **604 empty strings**, which are missing conservation metadata rather than verified status values.
- Original `family` includes **13** records with the malformed spelling `Icthyopidae` and **56** records with `Uropeltidae (E)` (classification and endemicity mixed in one field). Within those 56 records, `Uropeltis ceylanica` has `endemicIndia: false`, conflicting with the family-level `(E)` marker; this conflict is preserved and flagged rather than resolved by assumption.
- Original `iucn` has **604** empty entries and **2** non-standard values that are not standalone IUCN category codes. A non-empty field is not necessarily a valid assessment.
- Three scientific-name strings have incorrect epithet capitalization; **8** records use the genus spelling `Tereturus`, while the current Reptile Database uses `Teretrurus`.
- No author citations, taxonomic source/version, assessment years, or per-field verification dates were stored in the original schema.

## 2. Corrections implemented with traceable evidence

| Issue | Records | Action | Evidence |
|---|---:|---|---|
| `Icthyopidae` malformed family label | 13 | Normalized to `Ichthyophiidae` under the current Amphibian Species of the World (ASW) hierarchy, which places both `Ichthyophis` and `Uraeotyphlus` there. | https://amphibiansoftheworld.amnh.org/Amphibia/Gymnophiona/Ichthyophiidae |
| `Uropeltidae (E)` mixes family and endemic marker | 56 | Family normalized to `Uropeltidae`; original label retained in `legacyFamilyLabel`. The old `endemicIndia` boolean is preserved but marked `legacy_unverified`; no new endemicity claims were inferred. | https://search.reptile-database.org/search?family=Uropeltidae |
| `Micrixalus Sali` capitalization | 1 | Corrected to `Micrixalus sali`; authorship recorded. Original string retained in `originalScientificName` and `synonyms`. | https://amphibiansoftheworld.amnh.org/Amphibia/Anura/Micrixalidae/Micrixalus/Micrixalus-sali |
| `Melanophidium Bilineatum` capitalization | 1 | Corrected to `Melanophidium bilineatum`; authorship recorded. Original string retained. | https://reptile-database.reptarium.cz/Melanophidium/bilineatum |
| `Tereturus` genus spelling | 8 | Corrected to `Teretrurus` for the eight affected records, using the current Reptile Database genus/species listings; authorship recorded where the database provides it. Original strings retained. | https://reptile-database.reptarium.cz/advanced_search?genus=Teretrurus&submit=Search |

Corrections are represented in `taxonomy_name_mapping.json` and the row-level `taxonomy_audit_ledger.csv`. Every changed taxon has a stable dataset `taxonId`; the original name is retained. **No observation records were rewritten.** Existing observations may continue to contain legacy names; the mapping file is for reconciliation, not an automatic migration.

## 3. Fields added to support explicit uncertainty

Each record now carries fields for `taxonId`, `originalScientificName`, `acceptedScientificName`, `authorship`, `synonyms`, `class`, `order`, `taxonomicVerificationStatus`, `taxonomicSourceUrl`, `taxonomicVerifiedOn`, `legacyFamilyLabel`, `endemicityStatus`, `distribution`, `distributionSourceUrl`, `conservationStatusCode`, `conservationAssessmentYear`, `conservationSourceUrl`, and `conservationVerificationStatus`.

- `class` is normalized from the existing `group` value (`Amphibian` → `Amphibia`; `Reptile` → `Reptilia`), and is labelled as derived from the old group field rather than independently verified.
- `acceptedScientificName`, `authorship`, `order`, distribution and assessment years remain null unless supported by evidence. The existing `scientificName` remains the displayed inventory label for taxa not reviewed individually.
- The existing `iucn` field is preserved exactly. A valid-looking code is copied into `conservationStatusCode`, but its assessment year/source remain missing and its verification status remains unverified. Malformed text is not converted into an IUCN category.
- `endemicIndia` is preserved as historical data, not asserted as newly verified. The new `endemicityStatus` makes this uncertainty explicit.

## 4. Issues identified but not automatically corrected

1. **Conservation assessments:** 604 original records have no IUCN code. The dataset does not contain assessment years or assessment URLs. Empty is not equivalent to Not Assessed, Data Deficient, or Least Concern.
2. **Malformed conservation values:** `Lycodon fasciolatus` has `anamalliensis synonym` in the IUCN field; `Ophiophagus kalinga` has `VU (as O. hannah complex)`. These are not standalone IUCN status codes. The text was preserved in `iucn`, with normalized status left null pending species-specific assessment evidence.
3. **Accepted name and authorship:** Most of the 618 taxa have not yet been individually checked against the relevant taxonomic authority. Authorship, accepted name, synonyms, and order are therefore not guessed.
4. **Common names:** Common names were retained as supplied and are not treated as authoritative or verified. They may vary by source and region.
5. **Endemicity and distribution:** `endemicIndia` is a legacy Boolean with no per-record evidence URL. No distribution ranges were invented. A complete review should verify each taxon individually and define whether endemicity means India-endemic, Western-Ghats-endemic, state/local endemic, or another geographic scope.
6. **Endemicity conflict:** `Uropeltis ceylanica` was marked `Uropeltidae (E)` in the family field but has `endemicIndia: false`. The family marker was removed from the family field and preserved in `legacyFamilyLabel`; the Boolean remains unchanged and flagged as legacy/unverified pending a species-specific source.
7. **Taxonomic uncertainty:** The dataset lacks a field for identification qualifiers such as `cf.`, `aff.`, or unresolved species complexes. These should be represented explicitly when the source or identification warrants them; they must not be added speculatively.
8. **Classification:** A class/order/family explorer is a taxonomic hierarchy, not a phylogenetic tree. A phylogenetic diagram should only be labelled as such if it is based on a sourced evolutionary hypothesis.
9. **Potential taxonomic turnover:** The Reptile Database and ASW are updated over time. Synonymies and genus transfers need a dated, species-level reconciliation pass rather than broad search-and-replace.

## 5. Verification state after this pass

- Records in the dataset: **618**.
- Exact duplicate scientific-name strings after corrections: **0**.
- Records with a documented taxonomic change in this pass: **70** (family changes and name changes can affect the same record).
- Fully verified species records: **0 claimed**. This pass verifies only the specific corrected fields for the cited records; it does not certify the full taxonomic metadata of those species or the entire checklist.

## 6. Traceable sources consulted

- Amphibian Species of the World, American Museum of Natural History, `Grandisoniidae`: https://amphibiansoftheworld.amnh.org/Amphibia/Gymnophiona/Grandisoniidae
- Amphibian Species of the World, `Ichthyophiidae`: https://amphibiansoftheworld.amnh.org/Amphibia/Gymnophiona/Ichthyophiidae
- Amphibian Species of the World, `Micrixalus sali`: https://amphibiansoftheworld.amnh.org/Amphibia/Anura/Micrixalidae/Micrixalus/Micrixalus-sali
- The Reptile Database, `Uropeltidae` search: https://search.reptile-database.org/search?family=Uropeltidae
- The Reptile Database, `Melanophidium bilineatum`: https://reptile-database.reptarium.cz/Melanophidium/bilineatum
- The Reptile Database, `Teretrurus` genus listings: https://reptile-database.reptarium.cz/advanced_search?genus=Teretrurus&submit=Search
- IUCN Red List: https://www.iucnredlist.org/ (species-specific assessment records and years still need to be added individually)

## 7. Recommended next step

Treat the current data as **partially normalized, not fully verified**. The next phase should be a species-by-species reconciliation against ASW for amphibians and the Reptile Database for reptiles, with IUCN assessment pages checked individually. Each confirmed change should be added to the audit ledger with a source URL, access date, old name, accepted name, and status of the evidence. Do not overwrite observation labels during that process.
