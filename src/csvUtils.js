export function csvCell(input) {
  let value = input == null ? "" : String(input);
  // Prefix spreadsheet formula operators, including after leading whitespace/control characters.
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(value)) value = `'${value}`;
  return `"${value.replace(/"/g, '""')}"`;
}
