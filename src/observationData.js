/** Additive normalisation for legacy local observations; unknown original values are retained. */
export const habitatCodes = {"Scrub forest":"SF", "Grassland":"GL", "Wetland":"WT", "Plantation / ornamental":"PL", "Built-up":"BU", "Evergreen / semi-evergreen forest":"ESF", "Deciduous forest":"DF", "Agricultural land":"AG", "Stream / river":"SR", "Other":"OTH"};
export const microhabitatCodes = {"On tree trunk":"OT", "In rock crevice":"RC", "In built-up crevice":"BC", "Under / on log":"UL", "Under / on rock":"UR", "Open ground":"OG", "Under soil surface":"US", "Leaf litter":"LL", "Ground with vegetation":"GV", "Inside water":"IW", "On shrub":"OS", "On wall":"OW", "On branch":"OB", "Other":"OH"};
const validLifeStages = new Set(["Uncertain", "Egg", "Tadpole", "Juvenile", "Adult"]);
const validGeoPrivacy = new Set(["Open", "Obscured", "Private"]);

export function normalizeObservationRecords(records) {
  if (!Array.isArray(records)) return [];
  return records.map(record => ({
    ...record,
    group: typeof record?.group === "string" && record.group.trim() ? record.group : "Unclassified",
    location: typeof record?.location === "string" ? record.location : "",
    species: typeof record?.species === "string" ? record.species : "",
    commonName: typeof record?.commonName === "string" ? record.commonName : "",
    schemaVersion: Math.max(2, Number(record?.schemaVersion) || 0),
    habitatCode: record?.habitatCode || habitatCodes[record?.habitat] || "",
    microhabitatCode: record?.microhabitatCode || microhabitatCodes[record?.microhabitat] || "",
    observationTimeBasis: record?.observationTimeBasis || (record?.observedAt ? (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(String(record.observedAt)) ? "Timestamp with timezone offset" : "Local wall time; timezone not stored") : ""),
    // Do not duplicate legacy base64 data on every app load. Legacy photoData remains intact;
    // edit/view code reads it as a fallback and moves it into photos only when the record is saved.
    photos: Array.isArray(record?.photos) ? record.photos : [],
    // Do not invent a creation time for legacy observations that never stored one.
    createdAt: record?.createdAt || null,
    updatedAt: record?.updatedAt || null,
    lifeStage: record?.group === "Reptile" && record?.lifeStage === "Tadpole" ? "Uncertain" : (validLifeStages.has(record?.lifeStage) ? record.lifeStage : "Uncertain"),
    weather: record?.weather || "Not recorded",
    geoPrivacy: validGeoPrivacy.has(record?.geoPrivacy) ? record.geoPrivacy : "Private"
  }));
}
