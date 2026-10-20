/** Validation shared by the observation form and lightweight regression checks. */
export function validateObservation(form) {
  if (!String(form.species ?? "").trim()) return "Add a scientific name or a temporary identification, such as “Unidentified frog”.";

  const observedAt = String(form.observedAt ?? "");
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(observedAt);
  if (!dateMatch) return "Enter a valid observation date and local time.";
  const [, y, mo, d, h, mi, sec = "0"] = dateMatch;
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(sec));
  if (date.getFullYear() !== Number(y) || date.getMonth() !== Number(mo) - 1 || date.getDate() !== Number(d) || date.getHours() !== Number(h) || date.getMinutes() !== Number(mi) || date.getSeconds() !== Number(sec)) {
    return "Enter a valid observation date and local time.";
  }

  const count = Number(form.count);
  if (String(form.count ?? "").trim() === "" || !Number.isFinite(count) || !Number.isInteger(count) || count < 1) {
    return "Number of individuals must be a whole number of at least 1.";
  }

  if (form.temperature !== "" && form.temperature != null) {
    const temperature = Number(form.temperature);
    if (!Number.isFinite(temperature) || temperature < -10 || temperature > 60) return "Enter a measured air temperature between -10 and 60 °C, or leave it blank.";
  }
  if (form.humidity !== "" && form.humidity != null) {
    const humidity = Number(form.humidity);
    if (!Number.isFinite(humidity) || humidity < 0 || humidity > 100) return "Relative humidity must be between 0 and 100%, or left blank.";
  }

  const latitudeText = String(form.latitude ?? "").trim();
  const longitudeText = String(form.longitude ?? "").trim();
  if (Boolean(latitudeText) !== Boolean(longitudeText)) return "Enter both latitude and longitude, or leave both blank.";
  if (latitudeText) {
    const latitude = Number(latitudeText);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) return "Enter a valid numeric latitude between -90 and 90.";
    const longitude = Number(longitudeText);
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return "Enter a valid numeric longitude between -180 and 180.";
  }
  return null;
}
